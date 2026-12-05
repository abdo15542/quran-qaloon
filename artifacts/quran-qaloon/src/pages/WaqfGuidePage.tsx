// دليل الوقف والابتداء — علامات الوقف في المصحف المضمّن (رواية قالون
// عن نافع فقط).
//
// العلامات تُفحص وقت التشغيل من النص المضمّن نفسه، ولا تُعرض إلا علامة
// وُجدت لها أمثلة فعلية في النص. النتيجة (فُحصت 2026-12-04 على
// QURAN_TEXT_QALOON، وطابقها المصدر الأصلي qaloon-raw.json حرفيًا):
// النص القالوني المضمّن يستعمل علامة وقف واحدة فقط هي ۖ (U+06D6،
// ٩٩٤٥ موضعًا في ٥١٧٦ آية، في آخر ٥٠٣٥ آية منها). أما باقي علامات
// الوقف المعروفة — م (وقف لازم، U+06D8)، لا (U+06D9)، ج (U+06DA)،
// صلى (U+06D7)، ∴ (U+06DB)، س (U+06DC)، ۝ (U+06DD) — فعددها صفر
// في النص كله، فلا تُعرض هنا بأمثلة مختلقة. وباقي العلامات الصغيرة
// في النص ليست وقفًا أصلًا: ۢ (U+06E2) إقلاب دائمًا (٦١١ موضعًا،
// كلها قبل باء — حتى عبر حدود الآيات وإلى بسملة السورة التالية)،
// ۬ (U+06EC) و ۪ (U+06EA) علامتا رسم قالوني (ألف وإمالة/وصل)،
// ۟ (U+06DF) صِفر الحرف الصامت، ۥ/ۦ مدّ الصلة، ࣰࣱࣲ تنوين مفتوح،
// ۞ (U+06DE) علامة حزب. فلا تُحسب أيٌّ منها علامة وقف.
// لا شبكة ولا ذكاء اصطناعي — كل شيء من النص المضمّن.
import { useMemo } from "react";
import { Link } from "wouter";
import { ArrowRight, Moon, Sun, BookOpen, Pause } from "lucide-react";
import { QURAN_TEXT, getAyah, displayAyahText } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

interface WaqfSign {
  id: string;
  /** العلامة نفسها كما تظهر في المصحف (محرف واحد من النص). */
  mark: string;
  /** كيف تُكتب وتُقرأ. */
  written: string;
  /** اسم الحكم. */
  name: string;
  /** سطر واحد: ماذا يفعل القارئ عندها. */
  rule: string;
  /** المحرف الذي يُبحث عنه في النص المضمّن. */
  find: string;
}

// العلامات القياسية التي تُفحص في النص المضمّن. تُعرض منها وقت التشغيل
// فقط العلامات التي وُجدت لها أمثلة فعلية؛ والباقي يُحذف تلقائيًا.
const CANDIDATE_SIGNS: WaqfSign[] = [
  {
    id: "qala",
    mark: "ۖ",
    written: "قلى",
    name: "الوقف أولى",
    rule: "قِفْ عندها؛ الوقف هنا أولى من الوصل، وهي العلامة التي يستعملها هذا المصحف في آخر معظم الآيات وفي مواضع الوقف داخل الآية.",
    find: "ۖ",
  },
  {
    id: "sila",
    mark: "ۗ",
    written: "صلى",
    name: "الوصل أولى",
    rule: "واصِل القراءة؛ الوصل هنا أولى من الوقف.",
    find: "ۗ",
  },
  {
    id: "lazim",
    mark: "ۘ",
    written: "م",
    name: "وقف لازم",
    rule: "قِفْ هنا حتمًا؛ الوصل يفسد المعنى أو يوهِم معنى غير مراد.",
    find: "ۘ",
  },
  {
    id: "la",
    mark: "ۙ",
    written: "لا",
    name: "لا تقف",
    rule: "لا تقف هنا؛ الوقف والابتداء بعده غير مناسبين.",
    find: "ۙ",
  },
  {
    id: "jaiz",
    mark: "ۚ",
    written: "ج",
    name: "وقف جائز",
    rule: "الوقف والوصل سواء؛ لك أن تقف ولك أن تواصل.",
    find: "ۚ",
  },
  {
    id: "muanaqa",
    mark: "ۛ",
    written: "∴",
    name: "وقف المعانقة",
    rule: "قف عند إحدى العلامتين فقط لا عند كليهما؛ الوقف عند إحداهما يغني عن الأخرى.",
    find: "ۛ",
  },
  {
    id: "sakta",
    mark: "ۜ",
    written: "س",
    name: "سكتة لطيفة",
    rule: "اسكت سكتة خفيفة دون أخذ نفس، ثم واصل القراءة.",
    find: "ۜ",
  },
  {
    id: "ayah-end",
    mark: "۝",
    written: "۝",
    name: "نهاية الآية",
    rule: "هنا تنتهي الآية؛ الوقف عندها وقف تام.",
    find: "۝",
  },
];

interface Example {
  surah: number;
  ayah: number;
  text: string;
  /** الكلمة التي تحمل العلامة (تُلوَّن في العرض). */
  word: string;
}

interface FoundSign extends WaqfSign {
  occurrences: number;
  ayahCount: number;
  examples: Example[];
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

export default function WaqfGuidePage({
  darkMode,
  toggleDarkMode,
}: {
  darkMode: boolean;
  toggleDarkMode: () => void;
}) {
  // فحص وقت التشغيل: عدّ كل علامة مرشحة في النص المضمّن، وخذ أول
  // آيتين تظهر فيهما العلامة داخل الآية (لا في آخرها فقط) — فالوقف
  // داخل الآية هو موضع الحاجة إلى الدليل، أما آخر الآية فالوقف عنده
  // ظاهر بنفسه. علامة بلا أمثلة لا تُعرض إطلاقًا.
  const foundSigns = useMemo<FoundSign[]>(() => {
    const out: FoundSign[] = [];
    for (const sign of CANDIDATE_SIGNS) {
      let occurrences = 0;
      let ayahCount = 0;
      for (const texts of QURAN_TEXT) {
        for (const text of texts) {
          const n = text.split(sign.find).length - 1;
          if (n > 0) {
            occurrences += n;
            ayahCount++;
          }
        }
      }
      if (ayahCount === 0) continue;
      const examples: Example[] = [];
      for (const s of SURAHS) {
        if (examples.length >= 2) break;
        for (let a = 1; a <= s.numberOfAyahs && examples.length < 2; a++) {
          const ayah = getAyah(s.number, a);
          if (!ayah || !ayah.text.includes(sign.find)) continue;
          const text = displayAyahText(s.number, a, ayah.text);
          // داخل الآية فقط: العلامة ليست الحرف الأخير من نص الآية.
          if (text.endsWith(sign.find) && text.indexOf(sign.find) === text.length - 1) continue;
          const word = text.split(/\s+/).find((w) => w.includes(sign.find));
          if (word) examples.push({ surah: s.number, ayah: a, text, word });
        }
      }
      out.push({ ...sign, occurrences, ayahCount, examples });
    }
    return out;
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-base text-primary flex items-center justify-center gap-1.5">
              <Pause className="w-5 h-5" /> دليل الوقف والابتداء
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        <div className="bg-card border border-border rounded-3xl p-4 mb-4">
          <div className="font-arabic text-base font-bold flex items-center gap-2 mb-2">
            <BookOpen className="w-5 h-5 text-primary" />
            ما الوقف والابتداء؟
          </div>
          <p className="text-[15px] leading-relaxed text-foreground">
            الوقف هو قطع القراءة عند موضع معيّن مع أخذ نَفَس، والابتداء هو
            استئناف القراءة من الموضع المناسب بعده. وعلامات الوقف في المصحف
            ترشدك أين تقف وأين تواصل، حتى لا يتغيّر المعنى. وفيما يلي
            العلامات التي تظهر فعلًا في المصحف المضمّن في هذا التطبيق
            (رواية قالون عن نافع)، مع أمثلة حيّة منها.
          </p>
        </div>

        <div className="space-y-3">
          {foundSigns.map((sign) => (
            <div
              key={sign.id}
              data-testid={`waqf-${sign.id}`}
              className="bg-card border border-border rounded-3xl overflow-hidden"
            >
              <div className="p-4">
                <div className="flex items-center gap-4">
                  <span className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="quran-text text-primary leading-none" style={{ fontSize: "44px" }}>
                      {sign.mark}
                    </span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-lg font-bold">
                      {sign.name} <span className="text-primary">({sign.written})</span>
                    </span>
                    <span className="block text-sm text-muted-foreground mt-0.5">
                      تظهر {toArabicNum(sign.occurrences)} مرة في {toArabicNum(sign.ayahCount)} آية
                    </span>
                  </span>
                </div>

                <p className="text-[15px] leading-relaxed text-foreground mt-3">{sign.rule}</p>

                {sign.examples.length > 0 && (
                  <div className="space-y-3 mt-4">
                    <div className="text-sm font-arabic font-bold text-muted-foreground">أمثلة من المصحف:</div>
                    {sign.examples.map((ex) => {
                      const surahName = SURAHS[ex.surah - 1]?.name ?? "";
                      const parts = ex.text.split(ex.word);
                      return (
                        <div key={`${ex.surah}:${ex.ayah}`} className="rounded-2xl border border-border bg-background p-3">
                          <div className="quran-text text-right leading-loose" dir="rtl" style={{ fontSize: "20px" }}>
                            {parts[0]}
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{ex.word}</span>
                            {parts.slice(1).join(ex.word)}
                          </div>
                          <div className="text-xs text-muted-foreground mt-2 text-right">
                            سورة {surahName} — آية {toArabicNum(ex.ayah)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center text-xs text-muted-foreground mt-4">
          جميع الأمثلة من المصحف المضمّن في التطبيق (رواية قالون عن نافع) — تعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
