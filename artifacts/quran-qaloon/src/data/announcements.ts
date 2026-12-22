// لوحة التنبيهات والأخبار أعلى الرئيسية (1.0.70).
// الأخبار مضمّنة في التطبيق وتعمل دون إنترنت؛ تُحدَّث مع كل إصدار جديد.
// كل خبر له تاريخ انتهاء اختياري — بعدها يختفي تلقائيًا.
// اللوحة لا تُخفى أبدًا: الضغط على خبر بلا رابط يفتح ورقة تفاصيله،
// والضغط على خبر له رابط ينتقل إليه مباشرة.
export type AnnouncementKind = "news" | "tip" | "reminder";

export interface Announcement {
  id: string;
  kind: AnnouncementKind;
  title: string;
  body: string;
  /** مسار داخل التطبيق يُفتح عند الضغط على الخبر (اختياري). */
  link?: string;
  /** تاريخ الانتهاء ISO (اختياري) — بعدها لا يظهر الخبر. */
  expiresAt?: string;
}

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: "merged-e-1137",
    kind: "news",
    title: "واجهة أندلسية مزخرفة جديدة",
    body: "رئيسية غنية بالزخرفة: قوس آية اليوم وبلاطات مقوّسة بمداليونات ذهبية، نهارًا وليلًا.",
    expiresAt: "2027-01-22",
  },
  {
    id: "timings-1136",
    kind: "news",
    title: "توقيت دقيق لكل آية",
    body: "الضغط على أي آية عند أي قارئ يشغّلها الآن من بدايتها بالضبط — لا مواضع تقريبية بعد اليوم.",
    expiresAt: "2027-01-22",
  },
  {
    id: "fixes-1134",
    kind: "news",
    title: "إصلاحات شاملة جديدة",
    body: "بحث الآية المنسوخة من المصحف، وتشغيل الآية برقمها، وتصفير الأذكار.",
    expiresAt: "2027-01-22",
  },
  {
    id: "update-check-1133",
    kind: "news",
    title: "إشعار التحديث صار فوريًا",
    body: "التطبيق يتحقق من التحديثات عند كل فتح، وزر «التحقق من التحديثات» في القائمة يفحص فورًا عند الضغط.",
    expiresAt: "2027-01-22",
  },
  {
    id: "hero-pairs-1132",
    kind: "news",
    title: "خلفيات تناسب الآية ومتزامنة معها",
    body: "كل خلفية في بطاقة الآية تناسب آيتها، وتتبدلان معًا في لحظة واحدة.",
    expiresAt: "2027-01-22",
  },
  {
    id: "auto-theme-1131",
    kind: "news",
    title: "مظهر تلقائي وخلفيات جديدة كل يوم",
    body: "التطبيق يعرف النهار من الليل وحده، وخلفيات الآية تتجدد يوميًا.",
    expiresAt: "2027-01-22",
  },
  {
    id: "home-1125",
    kind: "news",
    title: "رئيسية جديدة",
    body: "واجهة واحدة: بطاقة آية وشبكة أقسام، وكل الأقسام في قائمة الثلاث شرطات أعلى الشاشة.",
    expiresAt: "2027-01-22",
  },
  // (1.0.134) redesign-1070 removed — expired 2026-12-18, dead entry.
  {
    id: "widget-1068",
    kind: "tip",
    title: "جرّبت الويدجت؟",
    body: "أضف ويدجت «ترتيل ليبيا» إلى شاشتك الرئيسية لترى آية اليوم والصلاة القادمة.",
  },
  {
    id: "backup-1068",
    kind: "tip",
    title: "احفظ نسخة احتياطية",
    body: "من صفحة «إحصائياتي» صدّر نسخة من المفضلة والتقدم والورد قبل تغيير هاتفك.",
    link: "/stats",
  },
];

export function getActiveAnnouncements(now: Date = new Date()): Announcement[] {
  return ANNOUNCEMENTS.filter((a) => !a.expiresAt || new Date(a.expiresAt).getTime() > now.getTime());
}
