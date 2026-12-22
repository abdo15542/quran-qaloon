package ly.tarteel.libya;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * [1.0.131 in-app update] Downloads a newer release APK and installs
 * it over the current app — the user's explicit order: a notice in
 * the announcement bar, one tap, download + install, no uninstall.
 *
 * The download URL may point to a direct .apk (GitHub Release asset)
 * or to a .zip containing app-release.apk (the CI artifact served by
 * nightly.link, referenced from version.json on main). Both are
 * handled here. Progress is reported to JS via "downloadProgress".
 *
 * Android 8+ requires the user to allow installs from this app once
 * («السماح من هذا المصدر»); when that grant is missing we open the
 * system screen for it and report state "needs-permission" — the
 * downloaded file is kept, so after granting, installDownloaded()
 * installs it immediately without re-downloading.
 */
@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {

    private File updateFile() {
        File dir = new File(getContext().getCacheDir(), "updates");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, "tarteel-update.apk");
    }

    @PluginMethod
    public void getInstalledVersion(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager()
                .getPackageInfo(getContext().getPackageName(), 0);
            JSObject ret = new JSObject();
            ret.put("versionCode", Build.VERSION.SDK_INT >= 28
                ? info.getLongVersionCode() : info.versionCode);
            ret.put("versionName", info.versionName);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("version unavailable");
        }
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("allowed", canRequestInstalls());
        call.resolve(ret);
    }

    private boolean canRequestInstalls() {
        if (Build.VERSION.SDK_INT < 26) return true;
        return getContext().getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        openPermissionScreen();
        call.resolve();
    }

    private void openPermissionScreen() {
        if (Build.VERSION.SDK_INT < 26) return;
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + getContext().getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("missing url");
            return;
        }
        new Thread(() -> {
            try {
                download(url, updateFile());
                finishInstall(call);
            } catch (Exception e) {
                call.reject("download failed: " + e.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void installDownloaded(PluginCall call) {
        File apk = updateFile();
        if (!apk.exists() || apk.length() == 0) {
            call.reject("no downloaded update");
            return;
        }
        finishInstall(call);
    }

    private void finishInstall(PluginCall call) {
        JSObject ret = new JSObject();
        // (1.0.135) The update notice appears as soon as version.json is
        // pushed, but the CI artifact needs a few minutes — tapping early
        // used to download and reinstall the SAME version, so the notice
        // correctly stayed and the user thought updating did nothing.
        // Refuse to install an APK that is not newer than the installed
        // app; JS tells the user it is still being prepared.
        if (!downloadedIsNewer()) {
            ret.put("state", "not-ready");
            call.resolve(ret);
            return;
        }
        if (!canRequestInstalls()) {
            openPermissionScreen();
            ret.put("state", "needs-permission");
            call.resolve(ret);
            return;
        }
        launchInstaller(updateFile());
        ret.put("state", "installing");
        call.resolve(ret);
    }

    /** True only if the downloaded APK is strictly newer than the installed app. */
    private boolean downloadedIsNewer() {
        try {
            PackageInfo archive = getContext().getPackageManager()
                .getPackageArchiveInfo(updateFile().getAbsolutePath(), 0);
            if (archive == null) return false;
            PackageInfo installed = getContext().getPackageManager()
                .getPackageInfo(getContext().getPackageName(), 0);
            long archiveCode = Build.VERSION.SDK_INT >= 28
                ? archive.getLongVersionCode() : archive.versionCode;
            long installedCode = Build.VERSION.SDK_INT >= 28
                ? installed.getLongVersionCode() : installed.versionCode;
            return archiveCode > installedCode;
        } catch (Exception e) {
            return false;
        }
    }

    private void launchInstaller(File apk) {
        Context ctx = getContext();
        Uri uri = FileProvider.getUriForFile(
            ctx, ctx.getPackageName() + ".fileprovider", apk);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
            | Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);
    }

    private void download(String url, File dest) throws Exception {
        File tmp = new File(dest.getParentFile(), "download.tmp");
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setInstanceFollowRedirects(true);
        conn.setConnectTimeout(20000);
        conn.setReadTimeout(60000);
        conn.setRequestProperty("User-Agent", "TarteelLibya-Update");
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
            throw new Exception("HTTP " + code);
        }
        long total = conn.getContentLengthLong();
        try (InputStream in = conn.getInputStream();
             FileOutputStream out = new FileOutputStream(tmp)) {
            byte[] buf = new byte[65536];
            long done = 0;
            int n;
            int lastPercent = -1;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                done += n;
                if (total > 0) {
                    int percent = (int) (done * 100 / total);
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        JSObject data = new JSObject();
                        data.put("percent", percent);
                        notifyListeners("downloadProgress", data);
                    }
                }
            }
        } finally {
            conn.disconnect();
        }
        // Direct APK or a zip wrapping app-release.apk (CI artifact)?
        // An APK is itself a zip, so look inside: a wrapper zip holds
        // an .apk entry; a real APK holds AndroidManifest.xml instead.
        if (extractApkIfWrapped(tmp, dest)) {
            tmp.delete();
        } else {
            if (dest.exists()) dest.delete();
            if (!tmp.renameTo(dest)) throw new Exception("cannot store apk");
        }
        if (!dest.exists() || dest.length() == 0) {
            throw new Exception("empty download");
        }
    }

    /** Extracts the .apk entry if this is a wrapper zip; false if the file itself is the APK. */
    private boolean extractApkIfWrapped(File zip, File dest) throws Exception {
        try (ZipInputStream zin = new ZipInputStream(new FileInputStream(zip))) {
            ZipEntry entry;
            while ((entry = zin.getNextEntry()) != null) {
                String name = entry.getName().toLowerCase();
                if (name.equals("androidmanifest.xml")) return false; // it IS an apk
                if (name.endsWith(".apk")) {
                    try (FileOutputStream out = new FileOutputStream(dest)) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = zin.read(buf)) > 0) out.write(buf, 0, n);
                    }
                    return true;
                }
            }
        }
        return false;
    }
}
