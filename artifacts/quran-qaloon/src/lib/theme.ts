import { getActiveLocation, getPrayerTimesForCoords } from "@/data/prayer-times";

/**
 * المظهر (1.0.131): تلقائي / نهاري / ليلي.
 * التلقائي يتبع الشمس فعليًا في موقع المستخدم: نهاري من الشروق
 * (الشروق) إلى المغرب، وليلي فيما عداه — بحساب مواقيت الصلاة نفسه
 * (MWL + تعديلات الأوقاف الليبية) ولمدينة/إحداثيات المستخدم الحالية.
 * قبل هذه النسخة لم يكن اختيار المستخدم يُحفظ أصلًا (كان يتبع نظام
 * الهاتف فقط)، فالافتراضي «تلقائي» لا يلغي أي اختيار سابق محفوظ.
 */
export type ThemeMode = "auto" | "light" | "dark";

const MODE_KEY = "tarteel_theme_mode";
/** شروق/مغرب اليوم محفوظان لسكربت index.html قبل أول رسم (لا وميض). */
const SUN_KEY = "tarteel_theme_sun";

export function getThemeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(MODE_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

export function setThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // storage unavailable
  }
}

/** هل الوقت الحالي ليلٌ (قبل الشروق أو من المغرب) في موقع المستخدم؟ */
export function isNightNow(now = new Date()): boolean {
  try {
    const loc = getActiveLocation();
    const t = getPrayerTimesForCoords(now, loc.lat, loc.lng);
    // خزّن حدود اليوم لبدء التشغيل القادم دون حساب ولا وميض.
    try {
      localStorage.setItem(
        SUN_KEY,
        JSON.stringify({
          d: now.toDateString(),
          sunrise: t.sunrise.getTime(),
          maghrib: t.maghrib.getTime(),
        })
      );
    } catch {
      // storage unavailable
    }
    return now.getTime() < t.sunrise.getTime() || now.getTime() >= t.maghrib.getTime();
  } catch {
    const h = now.getHours();
    return h < 6 || h >= 19;
  }
}

/** الوضع الليلي الفعلي الآن حسب الإعداد المختار. */
export function resolveDark(mode: ThemeMode, now = new Date()): boolean {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  return isNightNow(now);
}
