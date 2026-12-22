/**
 * خلفيات ودجت الآية اليومية (1.0.131): مجموعة كبيرة من المشاهد
 * الدينية المرسومة، وكل يوم تُختار ستة منها بترتيب مختلف حتميًا
 * من تاريخ اليوم — فخلفيات اليوم غير خلفيات أمس، دون إنترنت ودون
 * أي عشوائية تتغير عند إعادة فتح التطبيق في اليوم نفسه.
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
 * مشاهد اليوم الستة بترتيبها: خلط حتمي ببذرة رقم اليوم (أيام منذ
 * 1970 بالتوقيت المحلي) ثم أخذ أول ستة. يومان متتاليان يعطيان
 * مجموعتين/ترتيبين مختلفين عمليًا دائمًا.
 */
export function heroScenesForDate(date = new Date(), count = 6): HeroSceneId[] {
  const dayNumber = Math.floor(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86400000
  );
  const rand = mulberry32(dayNumber * 2654435761);
  const ids = [...HERO_SCENE_IDS];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, count);
}
