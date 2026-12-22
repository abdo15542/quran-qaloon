import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { copyTextToClipboard } from "./copy";

/**
 * مشاركة نص (1.0.130): على الهاتف نستخدم ورقة مشاركة أندرويد الأصلية
 * عبر إضافة Capacitor — Web Share API داخل WebView غير موثوقة وكانت
 * تُظهر فقاعة تحديد النص/النسخ بدل ورقة المشاركة. على الويب:
 * navigator.share ثم النسخ احتياطيًا.
 */
export async function shareText(
  text: string,
  title = "ترتيل ليبيا",
): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  // أي تحديد نص عالق يُمسح حتى لا تظهر فقاعة النسخ فوق الورقة.
  try { window.getSelection()?.removeAllRanges(); } catch { /* تجاهل */ }
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({ title, text, dialogTitle: title });
      return "shared";
    } catch (e) {
      const msg = String((e as Error)?.message ?? e).toLowerCase();
      if (msg.includes("cancel")) return "cancelled";
      return (await copyTextToClipboard(text)) ? "copied" : "failed";
    }
  }
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return "shared";
    }
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    if (msg.includes("abort") || msg.includes("cancel")) return "cancelled";
  }
  return (await copyTextToClipboard(text)) ? "copied" : "failed";
}
