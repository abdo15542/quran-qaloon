// ترتيب النزول (1.0.122): السور مرتبة حسب نزولها، الأولى نزولًا أولًا.
// الترتيب من src/data/revelation-order.ts (الترتيب التقليدي المنشور،
// مصدره api.quran.com — حقل revelation_order؛ يبدأ بـ 96 العلق وينتهي
// بـ 110 النصر). أسماء السور وأرقامها وعدد آياتها ونوعها (مكية/مدنية)
// من src/data/surahs.ts — لم تُكتب أي سورة يدويًا.
//
// التحقق (أُجري قبل البناء، 2026-12-04):
// - REVELATION_ORDER: 114 مدخلًا، السور 1–114 كل منها مرة واحدة
//   بالضبط، وقيم ترتيب النزول 1–114 كل منها مرة واحدة بالضبط؛
//   أول خمس: 96، 68، 73، 74، 1؛ وآخرها: 110.
// - لكن أعداد مكية/مدنية في البيانات المضمّنة لا تطابق العدد الشائع
//   86 مكية / 28 مدنية: surahs.ts يصنّف 82 مكية و20 مدنية و12
//   «مختلف فيها» (1، 13، 55، 61، 64، 83، 97، 98، 99، 112، 113،
//   114). لم يُخترع تصنيف بديل — الصفحة تعرض تصنيف البيانات كما هو،
//   وتذكر هذا الفرق صراحة في الملاحظة أسفل القائمة.
//
// سياق النزول: سطر قصير لكل سورة ورد لها سبب نزول في الكتاب المضمّن
// src/data/asbab.ts (أسباب نزول القرآن — الواحدي؛ 564 موضعًا في 82
// سورة). السطر مقتطف حرفيًا من أول موضع للسورة في الكتاب (أدنى رقم
// آية)، مقتطعًا عند أول فقرة ومختصرًا — لا قصة مخترعة. السور الـ 32
// التي لا موضع لها في الكتاب تظهر بلا سطر سياق.
import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, BookOpen, Moon, Sun } from "lucide-react";
import { SURAHS } from "@/data/surahs";
import { REVELATION_ORDER } from "@/data/revelation-order";
import { ASBAB, ASBAB_SOURCE_NAME } from "@/data/asbab";

interface RevelationOrderPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

type Filter = "all" | "meccan" | "medinan";

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

/** أول موضع أسباب نزول لكل سورة (أدنى رقم آية) + عدد المواضع فيها. */
const ASBAB_BY_SURAH: Map<number, { count: number; firstText: string }> = (() => {
  const map = new Map<number, { count: number; firstAyah: number; firstText: string }>();
  for (const [key, text] of Object.entries(ASBAB)) {
    const [s, a] = key.split(":").map(Number);
    const cur = map.get(s);
    if (!cur || a < cur.firstAyah) {
      map.set(s, { count: (cur?.count ?? 0) + 1, firstAyah: a, firstText: text });
    } else {
      cur.count += 1;
    }
  }
  const out = new Map<number, { count: number; firstText: string }>();
  for (const [s, v] of map) out.set(s, { count: v.count, firstText: v.firstText });
  return out;
})();

/** سطر السياق: الفقرة الأولى من أول موضع، مختصرة دون اختراع. */
function contextExcerpt(text: string, maxLen = 140): string {
  const firstPara = text.split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
  if (firstPara.length <= maxLen) return firstPara;
  const cut = firstPara.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut) + "…";
}

const BADGE_STYLE: Record<string, string> = {
  Meccan: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Medinan: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Disputed: "bg-muted text-muted-foreground",
};

const BADGE_LABEL: Record<string, string> = {
  Meccan: "مكية",
  Medinan: "مدنية",
  Disputed: "مختلف فيها",
};

export default function RevelationOrderPage({ darkMode, toggleDarkMode }: RevelationOrderPageProps) {
  const [, navigate] = useLocation();
  const [filter, setFilter] = useState<Filter>("all");

  const rows = useMemo(() => {
    return REVELATION_ORDER.map((surahNumber, i) => {
      const surah = SURAHS.find((s) => s.number === surahNumber);
      if (!surah) return null;
      return { revelationNumber: i + 1, surah, asbab: ASBAB_BY_SURAH.get(surahNumber) };
    }).filter((r): r is NonNullable<typeof r> => r !== null);
  }, []);

  const counts = useMemo(() => {
    let meccan = 0;
    let medinan = 0;
    for (const r of rows) {
      if (r.surah.revelationType === "Meccan") meccan += 1;
      else if (r.surah.revelationType === "Medinan") medinan += 1;
    }
    return { all: rows.length, meccan, medinan };
  }, [rows]);

  const visible = rows.filter((r) => {
    if (filter === "meccan") return r.surah.revelationType === "Meccan";
    if (filter === "medinan") return r.surah.revelationType === "Medinan";
    return true;
  });

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "الكل", count: counts.all },
    { id: "meccan", label: "مكية", count: counts.meccan },
    { id: "medinan", label: "مدنية", count: counts.medinan },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/">
              <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <BookOpen className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg text-primary">ترتيب النزول</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
              {toArabicNum(counts.all)} سورة
            </span>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6">
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          السور مرتبة حسب نزولها: أول ما نزل سورة العلق، وآخر ما نزل سورة النصر — حسب الترتيب
          التقليدي المنشور. اضغط أي سورة لفتحها.
        </p>

        <div className="flex gap-2 mb-5" role="tablist" aria-label="تصفية حسب مكان النزول">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-arabic transition-colors ${
                filter === f.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-foreground hover:border-primary/50"
              }`}
            >
              {f.label} ({toArabicNum(f.count)})
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {visible.map(({ revelationNumber, surah, asbab }) => (
            <button
              key={surah.number}
              onClick={() => navigate(`/surah/${surah.number}`)}
              className="w-full text-right bg-card border border-border rounded-2xl p-4 hover:border-primary/50 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-arabic text-lg flex-shrink-0">
                    {toArabicNum(revelationNumber)}
                  </span>
                  <div className="min-w-0">
                    <div className="font-arabic text-base text-foreground">
                      سورة {surah.name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      ترتيب النزول {toArabicNum(revelationNumber)} • رقمها في المصحف{" "}
                      {toArabicNum(surah.number)} • {toArabicNum(surah.numberOfAyahs)} آية
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-arabic ${BADGE_STYLE[surah.revelationType]}`}
                  >
                    {BADGE_LABEL[surah.revelationType]}
                  </span>
                  <span className="text-primary text-lg">‹</span>
                </div>
              </div>
              {asbab && (
                <div className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {contextExcerpt(asbab.firstText)}
                  <div className="text-xs mt-1">
                    المصدر: {ASBAB_SOURCE_NAME}
                    {asbab.count > 1 ? ` — ${toArabicNum(asbab.count)} مواضع في السورة` : ""}
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed mt-6">
          ملاحظة: البيانات المضمّنة في التطبيق تصنّف {toArabicNum(counts.meccan)} سورة مكية و
          {toArabicNum(counts.medinan)} مدنية و{toArabicNum(counts.all - counts.meccan - counts.medinan)}{" "}
          مختلفًا فيها، وهذا يختلف عن العدد الشائع 86 مكية / 28 مدنية لأن 12 سورة مصنّفة
          «مختلف فيها» في البيانات؛ لم يُغيَّر أي تصنيف. سطور السياق مقتطفات حرفية من كتاب
          أسباب النزول المضمّن، والسور التي لا موضع لها فيه تظهر بلا سطر سياق.
        </p>
      </div>
    </div>
  );
}
