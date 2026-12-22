/**
 * أزواج ودجت الآية اليومية (1.0.132): كل آية مقترنة بمشهد يناسب
 * معناها ومزاجها اقترانًا مقصودًا — لا خلط عشوائي بين الآيات
 * والخلفيات. كل يوم تُختار ستة أزواج بترتيب مختلف حتميًا من تاريخ
 * اليوم، فأزواج اليوم غير أزواج أمس، دون إنترنت ودون عشوائية
 * تتغير عند إعادة فتح التطبيق في اليوم نفسه.
 * نصوص الآيات تُقرأ من النص المضمّن برواية قالون، لا تُكتب هنا.
 */
export const HERO_SCENE_IDS = [
  "mosque-sunset",
  "kaaba",
  "green-dome",
  "mushaf",
  "lantern",
  "crescent-stars",
  "geometric",
  "desert-palm",
  "sea-horizon",
  "mountain-dawn",
  "olive",
  "beads",
  "minaret",
  "arch-window",
  "mosque-night",
  "dunes-moon",
] as const;

export type HeroSceneId = (typeof HERO_SCENE_IDS)[number];

export const HERO_SCENE_NAMES: Record<HeroSceneId, string> = {
  "mosque-sunset": "مسجد عند الغروب",
  kaaba: "الكعبة المشرفة",
  "green-dome": "القبة الخضراء",
  mushaf: "المصحف المفتوح",
  lantern: "فانوس رمضان",
  "crescent-stars": "هلال ونجوم",
  geometric: "زخرفة إسلامية",
  "desert-palm": "نخيل الصحراء",
  "sea-horizon": "أفق البحر",
  "mountain-dawn": "فجر الجبال",
  olive: "غصن الزيتون",
  beads: "المسبحة",
  minaret: "المئذنة",
  "arch-window": "نافذة مقوّسة",
  "mosque-night": "مسجد في الليل",
  "dunes-moon": "كثبان وقمر",
};

export interface HeroPair {
  scene: HeroSceneId;
  surah: number;
  ayah: number;
  /** وجه المناسبة بين الآية والمشهد (للمراجعة، لا يُعرض). */
  why: string;
}

/**
 * الأزواج المنسّقة (٢٢): الآية ومشهدها متلازمان دائمًا، والتدوير
 * اليومي يبدّل الأزواج كاملة لا يفصل الآية عن خلفيتها.
 */
export const HERO_PAIRS: HeroPair[] = [
  // الغروب وقت الأصيل — التسبيح بكرة وأصيلًا.
  { scene: "mosque-sunset", surah: 33, ayah: 42, why: "وسبحوه بكرة وأصيلا — الغروب هو الأصيل" },
  { scene: "mosque-sunset", surah: 76, ayah: 25, why: "واذكر اسم ربك بكرة وأصيلا" },
  // الكعبة — التوحيد وأول بيت.
  { scene: "kaaba", surah: 112, ayah: 1, why: "قل هو الله أحد — عند بيت الله" },
  { scene: "kaaba", surah: 3, ayah: 96, why: "إن أول بيت وضع للناس للذي ببكة" },
  // القبة الخضراء — رحمة النبي ﷺ للعالمين.
  { scene: "green-dome", surah: 21, ayah: 107, why: "وما أرسلناك إلا رحمة للعالمين — مسجده ﷺ" },
  // المصحف المفتوح — اقرأ، وهذا الكتاب.
  { scene: "mushaf", surah: 96, ayah: 1, why: "اقرأ باسم ربك الذي خلق" },
  { scene: "mushaf", surah: 2, ayah: 2, why: "ذلك الكتاب لا ريب فيه هدى للمتقين" },
  // فانوس رمضان — ليلة القدر.
  { scene: "lantern", surah: 97, ayah: 3, why: "ليلة القدر خير من ألف شهر" },
  // الهلال والنجوم — مواقع النجوم وليلة القدر.
  { scene: "crescent-stars", surah: 56, ayah: 75, why: "فلا أقسم بمواقع النجوم" },
  { scene: "crescent-stars", surah: 97, ayah: 1, why: "إنا أنزلناه في ليلة القدر" },
  // الزخرفة — غاية الخلق: العبادة.
  { scene: "geometric", surah: 51, ayah: 56, why: "وما خلقت الجن والإنس إلا ليعبدون" },
  // نخلة الصحراء — جذع النخلة لمريم.
  { scene: "desert-palm", surah: 19, ayah: 25, why: "وهزي إليك بجذع النخلة" },
  // البحر — مرج البحرين وآلاء الرحمن.
  { scene: "sea-horizon", surah: 55, ayah: 19, why: "مرج البحرين يلتقيان" },
  { scene: "sea-horizon", surah: 55, ayah: 13, why: "فبأي آلاء ربكما تكذبان — نعم البحر" },
  // فجر الجبال — اليسر بعد العسر، والضحى.
  { scene: "mountain-dawn", surah: 94, ayah: 6, why: "إن مع العسر يسرا — نور بعد ظلمة" },
  { scene: "mountain-dawn", surah: 93, ayah: 1, why: "والضحى — ضياء الصباح" },
  // غصن الزيتون — والتين والزيتون.
  { scene: "olive", surah: 95, ayah: 1, why: "والتين والزيتون" },
  // المسبحة — الذكر والتبتل.
  { scene: "beads", surah: 73, ayah: 8, why: "واذكر اسم ربك وتبتل إليه تبتيلا" },
  // المئذنة — المساجد لله.
  { scene: "minaret", surah: 72, ayah: 18, why: "وأن المساجد لله فلا تدعوا مع الله أحدا" },
  // النافذة المقوّسة — نور الذكر.
  { scene: "arch-window", surah: 2, ayah: 152, why: "فاذكروني أذكركم واشكروا لي" },
  // مسجد الليل — طمأنينة القلوب بذكر الله.
  { scene: "mosque-night", surah: 13, ayah: 28, why: "ألا بذكر الله تطمئن القلوب" },
  // الكثبان والقمر — الليل إذا يغشى.
  { scene: "dunes-moon", surah: 92, ayah: 1, why: "والليل إذا يغشى" },
];

/** مولّد حتمي صغير (mulberry32) من بذرة اليوم. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * أزواج اليوم الستة بترتيبها: خلط حتمي ببذرة رقم اليوم (أيام منذ
 * 1970 بالتوقيت المحلي) ثم أخذ أول ستة. يومان متتاليان يعطيان
 * مجموعتين/ترتيبين مختلفين عمليًا دائمًا — والآية لا تنفصل عن
 * مشهدها المناسب لها أبدًا.
 */
export function heroPairsForDate(date = new Date(), count = 6): HeroPair[] {
  const dayNumber = Math.floor(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86400000
  );
  const rand = mulberry32(dayNumber * 2654435761);
  const pairs = [...HERO_PAIRS];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.slice(0, count);
}
