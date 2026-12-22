// دروس التجويد — ١٨ درسًا، درس لكل حكم من أحكام التجويد.
// كل الأمثلة حقيقية من المصحف المضمّن في التطبيق (رواية قالون عن نافع
// فقط)، والحروف الملوّنة بنفس ألوان صفحة السورة (TajweedText):
// المد أحمر، الغنة والإقلاب أخضر، الإخفاء والإدغام أزرق،
// القلقلة سماوي، وما لا يُنطق رمادي. لا شبكة ولا ذكاء اصطناعي.
// التقدّم محفوظ محليًا في localStorage بمفتاح quran_tajweed_lessons_v1.
import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, BookOpen, Check, CheckCircle2,
  ChevronDown, GraduationCap,
} from "lucide-react";
import { TAJWEED, TAJWEED_RULES } from "@/data/tajweed";
import { TAJWEED_RULE_INFO } from "@/data/tajweed-rules";
import { QURAN_TEXT } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

const STORAGE_KEY = "quran_tajweed_lessons_v1";
const TOTAL_LESSONS = TAJWEED_RULES.length;

/** نفس ألوان التجويد المستعملة في TajweedText.tsx (مفتاح المصاحف الملوّنة). */
const RULE_CLASS: Record<string, string> = {
  // المد — أحمر
  madd_2: "text-red-600 dark:text-red-400",
  madd_246: "text-red-600 dark:text-red-400",
  madd_6: "text-red-600 dark:text-red-400",
  madd_muttasil: "text-red-600 dark:text-red-400",
  madd_munfasil: "text-red-600 dark:text-red-400",
  // الغنة والإقلاب — أخضر
  ghunnah: "text-green-600 dark:text-green-400",
  iqlab: "text-green-600 dark:text-green-400",
  // الإخفاء والإدغام — أزرق
  ikhfa: "text-emerald-600 dark:text-emerald-400",
  ikhfa_shafawi: "text-emerald-600 dark:text-emerald-400",
  idghaam_ghunnah: "text-emerald-600 dark:text-emerald-400",
  idghaam_no_ghunnah: "text-emerald-600 dark:text-emerald-400",
  idghaam_shafawi: "text-emerald-600 dark:text-emerald-400",
  idghaam_mutajanisayn: "text-emerald-600 dark:text-emerald-400",
  idghaam_mutaqaribayn: "text-emerald-600 dark:text-emerald-400",
  // القلقلة — سماوي
  qalqalah: "text-emerald-600 dark:text-emerald-400",
  // لا تُنطق — رمادي
  hamzat_wasl: "text-zinc-400 dark:text-zinc-500",
  lam_shamsiyyah: "text-zinc-400 dark:text-zinc-500",
  silent: "text-zinc-400 dark:text-zinc-500",
};

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function loadCompleted(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr.filter((id) => TAJWEED_RULES.includes(id)) : []);
  } catch {
    return new Set();
  }
}

function saveCompleted(s: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...s]));
  } catch {
    // storage unavailable
  }
}

interface TajweedExample {
  surah: number;
  ayah: number;
  start: number;
  end: number;
}

export default function TajweedLessonsPage({
  darkMode,
  toggleDarkMode,
}: {
  darkMode: boolean;
  toggleDarkMode: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Set<string>>(() => loadCompleted());

  // أول ٣ آيات مختلفة لكل حكم، من بيانات التجويد المضمّنة.
  // TAJWEED مفتاحه "سورة:آية" وقيمه [ruleIndex, start, end] بإحداثيات
  // النص المضمّن نفسه، فيُعرض النص كما هو دون قصّ البسملة حتى تبقى
  // الإحداثيات صحيحة.
  const examplesByRule = useMemo(() => {
    const out: Record<string, TajweedExample[]> = {};
    for (const id of TAJWEED_RULES) out[id] = [];
    for (const [key, spans] of Object.entries(TAJWEED)) {
      const [surah, ayah] = key.split(":").map(Number);
      const seenInAyah = new Set<number>();
      for (const [ruleIndex, start, end] of spans) {
        if (seenInAyah.has(ruleIndex)) continue;
        seenInAyah.add(ruleIndex);
        const id = TAJWEED_RULES[ruleIndex];
        if (id && out[id].length < 3) {
          out[id].push({ surah, ayah, start, end });
        }
      }
      if (TAJWEED_RULES.every((id) => out[id].length >= 3)) break;
    }
    return out;
  }, []);

  const doneCount = completed.size;
  const pct = Math.round((doneCount / TOTAL_LESSONS) * 100);

  const toggleComplete = (id: string) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveCompleted(next);
      return next;
    });
  };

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
              <GraduationCap className="w-5 h-5" /> دروس التجويد
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* Progress */}
        <div className="bg-card border border-border rounded-3xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-arabic text-base font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              تقدّمك في الدروس
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">
              <bdi dir="ltr" className="tabular-nums">{doneCount} / {TOTAL_LESSONS}</bdi> درسًا
            </span>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          {doneCount === TOTAL_LESSONS ? (
            <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-2 font-arabic">
              ✦ أحسنت! أتممت جميع دروس التجويد — بارك الله فيك
            </div>
          ) : (
            <div className="text-xs text-muted-foreground mt-2">
              اضغط على أي درس لفتحه، واقرأ الشرح والأمثلة من المصحف، ثم اضغط «أتممت الدرس».
            </div>
          )}
        </div>

        {/* Lessons */}
        <div className="space-y-3">
          {TAJWEED_RULES.map((ruleId, idx) => {
            const info = TAJWEED_RULE_INFO[ruleId];
            const examples = examplesByRule[ruleId] ?? [];
            const isOpen = openId === ruleId;
            const isDone = completed.has(ruleId);
            const colorClass = RULE_CLASS[ruleId] ?? "";
            return (
              <div
                key={ruleId}
                data-testid={`tajweed-lesson-${ruleId}`}
                className={`bg-card border rounded-3xl overflow-hidden transition-all ${
                  isDone ? "border-emerald-300 dark:border-emerald-700" : "border-border"
                }`}
              >
                <button
                  onClick={() => setOpenId(isOpen ? null : ruleId)}
                  className="w-full flex items-center gap-3 p-4 text-right"
                >
                  <span
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      isDone
                        ? "bg-emerald-500 text-white"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {isDone ? <Check className="w-5 h-5" /> : toArabicNum(idx + 1)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-base font-bold truncate">
                      {info?.name ?? ruleId}
                    </span>
                    <span className="block text-xs text-muted-foreground mt-0.5">
                      {isDone ? "درس مُتمَم ✓" : `${toArabicNum(examples.length)} أمثلة من المصحف`}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4">
                    <p className="text-[15px] leading-relaxed text-foreground mb-4">
                      {info?.desc ?? ""}
                    </p>

                    {examples.length === 0 ? (
                      <div className="rounded-2xl bg-muted p-3 text-sm text-muted-foreground mb-4">
                        لا توجد أمثلة موثقة لهذا الحكم في البيانات
                      </div>
                    ) : (
                      <div className="space-y-3 mb-4">
                        <div className="text-sm font-arabic font-bold text-muted-foreground">
                          أمثلة من المصحف — الحروف الملوّنة هي موضع الحكم:
                        </div>
                        {examples.map((ex) => {
                          const text = QURAN_TEXT[ex.surah - 1]?.[ex.ayah - 1] ?? "";
                          const surahName = SURAHS[ex.surah - 1]?.name ?? "";
                          const start = Math.max(0, Math.min(ex.start, text.length));
                          const end = Math.max(start, Math.min(ex.end, text.length));
                          return (
                            <div
                              key={`${ex.surah}:${ex.ayah}`}
                              className="rounded-2xl border border-border bg-background p-3"
                            >
                              <div
                                className="quran-text text-right leading-loose"
                                dir="rtl"
                                style={{ fontSize: "20px" }}
                              >
                                {text.slice(0, start)}
                                <span className={`${colorClass} font-bold`}>
                                  {text.slice(start, end)}
                                </span>
                                {text.slice(end)}
                              </div>
                              <div className="text-xs text-muted-foreground mt-2 text-right">
                                سورة {surahName} — آية {toArabicNum(ex.ayah)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <button
                      data-testid={`tajweed-done-${ruleId}`}
                      onClick={() => toggleComplete(ruleId)}
                      className={`w-full py-3 rounded-2xl font-arabic text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                        isDone
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-600 text-white hover:opacity-90"
                      }`}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      {isDone ? "تم إتمام الدرس — اضغط للتراجع" : "أتممت الدرس"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center text-xs text-muted-foreground mt-4">
          جميع الأمثلة من المصحف المضمّن في التطبيق (رواية قالون عن نافع) — تعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
