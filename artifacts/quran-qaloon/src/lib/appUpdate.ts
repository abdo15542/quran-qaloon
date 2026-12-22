import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

/**
 * التحديث داخل التطبيق (1.0.131) — بطلب المستخدم: عند صدور تحديث
 * جديد يظهر إشعار تلقائيًا في شريط الإعلانات أعلى الرئيسية، وبضغطة
 * واحدة يُحمَّل ويُثبَّت فوق النسخة الحالية دون حذف.
 *
 * مصدر التحديث (يعمل للإصدارات القادمة دون تغيير في التطبيق):
 * 1) GitHub Releases: أحدث إصدار في abdo15542/quran-qaloon إن وُجد
 *    وبه ملف APK.
 * 2) وإلا ملف version.json على فرع main — يُحدَّث مع كل بناء برقم
 *    الإصدار ورابط حزمة البناء (nightly.link لقطعة CI الأخيرة).
 * الفحص عند كل فتح وعودة للتطبيق (1.0.133: كان مقيّدًا بمرة كل
 * ٦ ساعات فتأخر إشعار التحديث عن المستخدم؛ الآن حدّ التكرار ٢٠ ثانية
 * فقط، وفحص دوري كل ٣٠ ثانية أثناء الاستخدام، مع كسر ذاكرة التخزين
 * المؤقت في كل طلب)، وصامت عند انقطاع الإنترنت. هذا الاستثناء الوحيد للإنترنت
 * بجانب تحميل الصوت، وبأمر صريح من المستخدم.
 */
export const CURRENT_VERSION_CODE = 141;
export const CURRENT_VERSION_NAME = "1.0.141";

const VERSION_JSON_URL =
  "https://raw.githubusercontent.com/abdo15542/quran-qaloon/main/version.json";
const RELEASES_API_URL =
  "https://api.github.com/repos/abdo15542/quran-qaloon/releases/latest";

const LAST_CHECK_KEY = "tarteel_update_last_check";
const FOUND_KEY = "tarteel_update_found";
const CHECK_INTERVAL_MS = 20 * 1000; // ٢٠ ثانية فقط — منع التكرار المتلاحق لا تأخير الإشعار

export interface UpdateInfo {
  versionCode: number;
  versionName: string;
  /** رابط APK مباشر أو حزمة zip تحوي app-release.apk. */
  url: string;
  notes?: string;
}

interface AppUpdateNative {
  getInstalledVersion(): Promise<{ versionCode: number; versionName: string }>;
  canInstall(): Promise<{ allowed: boolean }>;
  downloadAndInstall(options: { url: string }): Promise<{ state: string }>;
  installDownloaded(): Promise<{ state: string }>;
  openInstallPermissionSettings(): Promise<void>;
  addListener(
    event: "downloadProgress",
    cb: (data: { percent: number }) => void
  ): Promise<PluginListenerHandle>;
}

const AppUpdate = registerPlugin<AppUpdateNative>("AppUpdate");

let currentUpdate: UpdateInfo | null = loadFound();
const listeners = new Set<() => void>();

function loadFound(): UpdateInfo | null {
  try {
    const raw = localStorage.getItem(FOUND_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw) as UpdateInfo;
    return u.versionCode > CURRENT_VERSION_CODE && u.url ? u : null;
  } catch {
    return null;
  }
}

function setCurrentUpdate(u: UpdateInfo | null) {
  currentUpdate = u;
  try {
    if (u) localStorage.setItem(FOUND_KEY, JSON.stringify(u));
    else localStorage.removeItem(FOUND_KEY);
  } catch {
    // storage unavailable
  }
  listeners.forEach((fn) => fn());
}

export function getCurrentUpdate(): UpdateInfo | null {
  return currentUpdate;
}

/**
 * (1.0.135) إعادة تحقق محلية فورية: إن صارت النسخة المثبّتة مساوية
 * لإشعار التحديث أو أحدث منه، يُمحى الإشعار فورًا — دون انتظار
 * الشبكة ودون إعادة تشغيل. شكوى المستخدم: حدّث التطبيق وبقيت
 * كلمة «تحديث جديد» ظاهرة. يُستدعى عند كل فحص وعودة للتطبيق،
 * وحتى عند فشل جلب الشبكة.
 */
export async function revalidateUpdateNotice(): Promise<void> {
  if (!currentUpdate) return;
  const installed = Math.max(CURRENT_VERSION_CODE, await installedVersionCode());
  if (currentUpdate.versionCode <= installed) setCurrentUpdate(null);
}

export function subscribeUpdate(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function parseVersionName(tag: string): { name: string; code: number } | null {
  const m = tag.replace(/^v/i, "").match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  const [, a, b, c] = m.map(Number) as unknown as [string, number, number, number];
  // ترقيم المشروع: versionCode في gradle هو رقم التصحيح نفسه (131 لـ 1.0.131).
  return { name: `${a}.${b}.${c}`, code: a === 1 && b === 0 ? c : a * 10000 + b * 100 + c };
}

async function installedVersionCode(): Promise<number> {
  if (Capacitor.isNativePlatform()) {
    try {
      const v = await AppUpdate.getInstalledVersion();
      if (v.versionCode > 0) return v.versionCode;
    } catch {
      // fall through to the bundled constant
    }
  }
  return CURRENT_VERSION_CODE;
}

async function fetchLatest(): Promise<UpdateInfo | null> {
  // 1) GitHub Releases إن وُجد إصدار منشور بملف APK.
  try {
    const r = await fetch(`${RELEASES_API_URL}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" },
    });
    if (r.ok) {
      const rel = await r.json();
      const parsed = parseVersionName(String(rel.tag_name ?? ""));
      const asset = (rel.assets ?? []).find((a: any) =>
        String(a.name ?? "").toLowerCase().endsWith(".apk")
      );
      if (parsed && asset?.browser_download_url) {
        return {
          versionCode: parsed.code,
          versionName: parsed.name,
          url: asset.browser_download_url,
          notes: typeof rel.body === "string" ? rel.body.slice(0, 400) : undefined,
        };
      }
    }
  } catch {
    // جرّب المصدر الثاني
  }
  // 2) version.json على main.
  const r = await fetch(`${VERSION_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!r.ok) return null;
  const v = await r.json();
  if (typeof v.versionCode !== "number" || typeof v.url !== "string") return null;
  return {
    versionCode: v.versionCode,
    versionName: String(v.versionName ?? ""),
    url: v.url,
    notes: typeof v.notes === "string" ? v.notes : undefined,
  };
}

export type UpdateCheckResult =
  | { status: "update"; update: UpdateInfo }
  | { status: "latest" }
  | { status: "error" };

let checkInFlight: Promise<UpdateCheckResult> | null = null;

/**
 * فحص التحديثات مفصّلًا (لزر «التحقق من التحديثات»): يميّز بين
 * «أنت على أحدث نسخة» و«تعذّر الفحص» حتى لا يُقال للمستخدم إنه محدَّث
 * بينما الفحص فشل أصلًا.
 */
export function checkForUpdateDetailed(force = false): Promise<UpdateCheckResult> {
  if (checkInFlight) return checkInFlight;
  checkInFlight = (async (): Promise<UpdateCheckResult> => {
    // (1.0.135) أولًا: إن كنّا قد حدّثنا فعلًا، امحُ الإشعار فورًا
    // محليًا قبل أي حدّ تكرار أو شبكة.
    await revalidateUpdateNotice();
    try {
      if (!force) {
        const last = Number(localStorage.getItem(LAST_CHECK_KEY) ?? 0);
        if (Date.now() - last < CHECK_INTERVAL_MS) {
          return currentUpdate
            ? { status: "update", update: currentUpdate }
            : { status: "latest" };
        }
      }
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
    } catch {
      // storage unavailable — تابع الفحص
    }
    try {
      const [latest, installed] = await Promise.all([fetchLatest(), installedVersionCode()]);
      if (!latest) {
        await revalidateUpdateNotice();
        return { status: "error" };
      }
      if (latest.versionCode > installed) {
        setCurrentUpdate(latest);
        return { status: "update", update: latest };
      }
      // وصلنا لأحدث نسخة: الإشعار يختفي فورًا (1.0.135).
      setCurrentUpdate(null);
      return { status: "latest" };
    } catch {
      await revalidateUpdateNotice();
      return { status: "error" };
    }
  })().finally(() => {
    checkInFlight = null;
  });
  return checkInFlight;
}

/**
 * فحص التحديثات الصامت عند كل فتح وعودة وكل ٣٠ ثانية أثناء الاستخدام.
 * يعيد التحديث المتاح إن وُجد أحدث من المثبّت، وصامت عند الفشل.
 */
export async function checkForUpdate(force = false): Promise<UpdateInfo | null> {
  const r = await checkForUpdateDetailed(force);
  return r.status === "update" ? r.update : currentUpdate;
}

export type DownloadState =
  | { phase: "downloading"; percent: number }
  | { phase: "installing" }
  | { phase: "needs-permission" }
  | { phase: "not-ready" }
  | { phase: "error"; message: string };

/** تحميل التحديث وتثبيته فوق الحالي، مع تقدم التحميل. */
export async function downloadAndInstallUpdate(
  update: UpdateInfo,
  onState: (s: DownloadState) => void
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    onState({ phase: "error", message: "التثبيت داخل التطبيق متاح على الهاتف فقط." });
    return;
  }
  let handle: PluginListenerHandle | null = null;
  try {
    onState({ phase: "downloading", percent: 0 });
    handle = await AppUpdate.addListener("downloadProgress", ({ percent }) =>
      onState({ phase: "downloading", percent })
    );
    const res = await AppUpdate.downloadAndInstall({ url: update.url });
    if (res.state === "needs-permission") onState({ phase: "needs-permission" });
    else if (res.state === "not-ready") onState({ phase: "not-ready" });
    else onState({ phase: "installing" });
  } catch (e) {
    onState({
      phase: "error",
      message: "تعذّر تحميل التحديث. تحقق من الإنترنت ثم أعد المحاولة.",
    });
  } finally {
    void handle?.remove();
  }
}

/** بعد منح «السماح من هذا المصدر»: ثبّت الملف المحمَّل مباشرة. */
export async function installDownloadedUpdate(
  onState: (s: DownloadState) => void
): Promise<void> {
  try {
    const res = await AppUpdate.installDownloaded();
    if (res.state === "needs-permission") onState({ phase: "needs-permission" });
    else if (res.state === "not-ready") onState({ phase: "not-ready" });
    else onState({ phase: "installing" });
  } catch {
    onState({ phase: "error", message: "لم نجد ملف التحديث المحمَّل — أعد التحميل." });
  }
}

export async function openInstallPermissionSettings(): Promise<void> {
  try {
    await AppUpdate.openInstallPermissionSettings();
  } catch {
    // لا شيء
  }
}
