package ly.tarteel.libya;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import java.io.IOException;

/**
 * Plays the full bundled adhan (res/raw/adhan.mp3, the full AlAdhan
 * a3, 124s; Fajr plays res/raw/adhan_fajr.mp3, Mishary, 187s, with
 * «الصلاة خير من النوم») with a MediaPlayer in a foreground
 * service — this is what makes the adhan play COMPLETELY and
 * automatically at prayer time:
 *
 * - A notification sound cannot do this: it stops the moment the
 *   notification is swiped away, and it is silenced by silent mode
 *   and Do Not Disturb.
 * - The player uses the ALARM audio stream (USAGE_ALARM), so it
 *   sounds even when the phone is silent or on vibrate — like an
 *   alarm clock — and keeps playing until the file ends.
 * - The foreground notification stays while it plays, with an
 *   "إيقاف الأذان" button; when the adhan ends the notification
 *   stays in the shade (dismissible) and the service stops itself.
 */
public class AdhanPlayerService extends Service {

    static final String CHANNEL_ID = "adhan-player";
    static final int NOTIF_ID = 9001;
    static final int PREALERT_NOTIF_ID = 9002;

    private MediaPlayer player;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel ch = new NotificationChannel(
            CHANNEL_ID, "تشغيل الأذان", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("إشعار تشغيل الأذان عند وقت الصلاة");
        // The MediaPlayer is the sound — the notification itself is silent.
        ch.setSound(null, null);
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            // Never play unprompted (system restart with a null intent).
            stopSelf();
            return START_NOT_STICKY;
        }
        if (intent.getBooleanExtra("stop", false)) {
            stopPlaying();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        String title = intent.getStringExtra(AdhanAlarms.EXTRA_TITLE);
        if (title == null || title.isEmpty()) title = "حان الآن وقت الصلاة";
        boolean fajr = intent.getBooleanExtra(AdhanAlarms.EXTRA_FAJR, false);
        String voice = intent.getStringExtra(AdhanAlarms.EXTRA_VOICE);
        // (1.0.140) Voice pre-alert: «اقترب موعد أذان X» + human voice.
        boolean prealert = "prealert".equals(intent.getStringExtra(AdhanAlarms.EXTRA_KIND));
        String body = intent.getStringExtra(AdhanAlarms.EXTRA_BODY);
        stopPlaying();
        Notification notif = buildNotification(title, prealert, body);
        int notifId = prealert ? PREALERT_NOTIF_ID : NOTIF_ID;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(notifId, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(notifId, notif);
        }
        if (prealert) startPlayingPreAlert(); else startPlaying(fajr, voice);
        return START_NOT_STICKY;
    }

    private Notification buildNotification(String title, boolean prealert, String body) {
        Intent stop = new Intent(this, AdhanAlarmReceiver.class);
        stop.setAction(AdhanAlarms.ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getBroadcast(
            this, 0, stop,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this, 0, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(prealert
                ? (body == null || body.isEmpty() ? "استعد للصلاة" : body)
                : "جارٍ تشغيل الأذان كاملًا — اضغط «إيقاف الأذان» لإسكاته")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentIntent(openPi)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(0, prealert ? "إيقاف التنبيه" : "إيقاف الأذان", stopPi)
            .build();
    }

    /** Raw resource id of the chosen voice; unknown ids fall back to the default adhan. */
    private static int voiceResId(String voice) {
        if ("makkah".equals(voice)) return R.raw.adhan_makkah;
        if ("madinah".equals(voice)) return R.raw.adhan_madinah;
        if ("mishary".equals(voice)) return R.raw.adhan_mishary;
        if ("aqsa".equals(voice)) return R.raw.adhan_aqsa;
        if ("abdulbasit".equals(voice)) return R.raw.adhan_abdulbasit;
        return R.raw.adhan;
    }

    /** (1.0.140) Play the bundled human-voice pre-alert clip. */
    private void startPlayingPreAlert() {
        try {
            java.io.File f = PreAlertVoice.file(getApplicationContext());
            if (f == null) { stopForeground(false); stopSelf(); return; }
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC) // same proven path as adhan (1.0.141)
                .build());
            mp.setDataSource(f.getAbsolutePath());
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setOnCompletionListener(p -> { stopForeground(false); stopSelf(); });
            mp.setOnErrorListener((p, what, extra) -> { stopForeground(true); stopSelf(); return true; });
            mp.setVolume(1f, 1f);
            mp.prepare();
            mp.start();
            player = mp;
        } catch (Exception e) {
            stopForeground(true);
            stopSelf();
        }
    }

    private void startPlaying(boolean fajr, String voice) {
        try {
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
            // Fajr has its own adhan («الصلاة خير من النوم»); the
            // other prayers play the chosen voice.
            int resId = fajr ? R.raw.adhan_fajr : voiceResId(voice);
            AssetFileDescriptor afd = getResources().openRawResourceFd(resId);
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setOnCompletionListener(p -> {
                // Adhan finished: leave the notification in the shade
                // (dismissible) and stop the service.
                stopForeground(false);
                stopSelf();
            });
            mp.setOnErrorListener((p, what, extra) -> {
                stopForeground(true);
                stopSelf();
                return true;
            });
            mp.prepare();
            mp.start();
            player = mp;
        } catch (IOException e) {
            stopForeground(true);
            stopSelf();
        }
    }

    private void stopPlaying() {
        if (player != null) {
            try {
                if (player.isPlaying()) player.stop();
            } catch (Exception ignored) {
            }
            try {
                player.release();
            } catch (Exception ignored) {
            }
            player = null;
        }
    }

    @Override
    public void onDestroy() {
        stopPlaying();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
