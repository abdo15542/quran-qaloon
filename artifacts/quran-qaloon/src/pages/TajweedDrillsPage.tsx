// تدريب أحكام التجويد — جولة من ١٠ أسئلة.
// كل سؤال يعرض آية حقيقية من المصحف المضمّن (رواية قالون عن نافع)
// مع مقطع واحد ملوّن — مقطع حقيقي من بيانات التجويد
// (src/data/tajweed.ts) مع حكمه الحقيقي — والمطلوب اختيار الحكم
// الصحيح من بين أربعة أحكام. كل الأسئلة تُولَّد وقت التشغيل من
// بيانات التجويد + النص المضمّن، ولا يوجد أي نص آية أو زوج
// سؤال/جواب مكتوب يدويًا في هذا الملف.
// أفضل نتيجة محفوظة محليًا في localStorage بمفتاح
// quran_tajweed_drills_best. لا شبكة ولا ذكاء اصطناعي.
import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, GraduationCap, Play, RotateCcw,
  CheckCircle2, XCircle, Trophy, ArrowLeft, Target, BookOpenText,
} from "lucide-react";
import { TAJWEED, TAJWEED_RULES } from "@/data/tajweed";
import { TAJWEED_RULE_INFO } from "@/data/tajweed-rules";
import { QURAN_TEXT } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const STORAGE_KEY = "quran_tajweed_drills_best";
const ROUND_SIZE = 10;
/** حدّ أقصى لتكرار الحكم نفسه في الجولة الواحدة، لتنويع الأسئلة. */
const MAX_PER_RULE = 2;

/** نفس ألوان التجويد المستعملة في TajweedText.tsx ودروس التجويد. */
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

function loadBest(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 0 && n <= ROUND_SIZE ? n : 0;
  } catch {
    return 0;
  }
}

function saveBest(n: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(n));
  } catch {
    // storage unavailable
  }
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface SpanCandidate {
  surah: number;
  ayah: number;
  start: number;
  end: number;
  ruleId: string;
}

interface DrillQuestion {
  surah: number;
  ayah: number;
  start: number;
  end: number;
  ruleId: string;
  choices: string[]; // معرّفات أحكام (rule ids) مخلوطة
}

/**
 * كل المقاطع الموسومة الصالحة في بيانات التجويد.
 * TAJWEED مفتاحه "سورة:آية" وقيمه [ruleIndex, start, end] بإحداثيات
 * أحرف (JS indices) في النص القالوني المضمّن نفسه (QURAN_TEXT)،
 * وruleIndex يشير إلى TAJWEED_RULES. يُحفَظ المقطع فقط إذا كانت
 * إحداثياته داخل حدود نص الآية فعلًا.
 */
function buildSpanPool(): SpanCandidate[] {
  const pool: SpanCandidate[] = [];
  for (const [key, spans] of Object.entries(TAJWEED)) {
    const [surah, ayah] = key.split(":").map(Number);
    if (!surah || !ayah) continue;
    const text = QURAN_TEXT[surah - 1]?.[ayah - 1];
    if (!text) continue;
    for (const [ruleIndex, start, end] of spans) {
      const ruleId = TAJWEED_RULES[ruleIndex];
      if (!ruleId || !TAJWEED_RULE_INFO[ruleId]) continue;
      if (start < 0 || end <= start || end > text.length) continue;
      pool.push({ surah, ayah, start, end, ruleId });
    }
  }
  return pool;
}

function genRound(pool: SpanCandidate[]): DrillQuestion[] {
  const shuffled = shuffle(pool);
  const usedAyahs = new Set<string>();
  const ruleCount = new Map<string, number>();
  const questions: DrillQuestion[] = [];
  for (const span of shuffled) {
    if (questions.length >= ROUND_SIZE) break;
    const ayahKey = `${span.surah}:${span.ayah}`;
    if (usedAyahs.has(ayahKey)) continue;
    const count = ruleCount.get(span.ruleId) ?? 0;
    if (count >= MAX_PER_RULE) continue;
    const distractors = shuffle(
      TAJWEED_RULES.filter((id) => id !== span.ruleId),
    ).slice(0, 3);
    if (distractors.length < 3) continue;
    usedAyahs.add(ayahKey);
    ruleCount.set(span.ruleId, count + 1);
    questions.push({
      surah: span.surah,
      ayah: span.ayah,
      start: span.start,
      end: span.end,
      ruleId: span.ruleId,
      choices: shuffle([span.ruleId, ...distractors]),
    });
  }
  return questions;
}

type Phase = "start" | "quiz" | "results";

export default function TajweedDrillsPage({ darkMode, toggleDarkMode }: Props) {
  const pool = useMemo(() => buildSpanPool(), []);
  const [phase, setPhase] = useState<Phase>("start");
  const [best, setBest] = useState<number>(loadBest);
  const [questions, setQuestions] = useState<DrillQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [pickedChoice, setPickedChoice] = useState<string | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const q = questions[qIndex];

  const startRound = () => {
    setQuestions(genRound(pool));
    setQIndex(0);
    setCorrectCount(0);
    setPickedChoice(null);
    setIsNewBest(false);
    setPhase("quiz");
  };

  const answer = (ruleId: string) => {
    if (!q || pickedChoice) return;
    setPickedChoice(ruleId);
    if (ruleId === q.ruleId) setCorrectCount((c) => c + 1);
  };

  const nextQuestion = () => {
    setPickedChoice(null);
    if (qIndex + 1 >= questions.length) {
      finishRound();
    } else {
      setQIndex((i) => i + 1);
    }
  };

  const finishRound = () => {
    if (correctCount > best) {
      saveBest(correctCount);
      setBest(correctCount);
      setIsNewBest(true);
    }
    setPhase("results");
  };

  return (
    <div className="min-h-screen bg-background" data-testid="tajweed-drills-page">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-base text-primary flex items-center justify-center gap-1.5">
              <GraduationCap className="w-5 h-5" /> تدريب أحكام التجويد
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {phase === "start" && (
          <div>
            <div className="bg-card border border-border rounded-3xl p-6 text-center mb-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                <GraduationCap className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="font-arabic text-2xl font-bold mb-2">تدريب أحكام التجويد</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                نعرض لك آية حقيقية من المصحف المضمّن — برواية قالون عن نافع —
                مع مقطع ملوّن فيها، وعليك أن تعرف ما حكم التجويد في هذا المقطع.
                كل الأسئلة من آيات المصحف نفسه، وتتغير في كل جولة.
              </p>
            </div>

            <div className="bg-card border border-border rounded-3xl p-4 text-center mb-4">
              <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
                <Target className="w-3.5 h-3.5" /> أفضل نتيجة
              </div>
              <div className="font-arabic text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                <bdi dir="ltr" className="tabular-nums">{best} / {ROUND_SIZE}</bdi>
              </div>
            </div>

            <div className="bg-card border border-border rounded-3xl p-5 mb-5">
              <div className="font-arabic text-base font-bold mb-3 flex items-center gap-2">
                <BookOpenText className="w-5 h-5 text-primary" /> كيف يعمل التدريب؟
              </div>
              <ul className="space-y-2.5 text-sm leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">١.</span>
                  <span>كل جولة <b>{toArabicNum(ROUND_SIZE)} أسئلة</b>، وكل سؤال آية من المصحف مع مقطع واحد ملوّن.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٢.</span>
                  <span>اختر <b>حكم التجويد</b> الصحيح للمقطع الملوّن من بين أربعة أحكام.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٣.</span>
                  <span>بعد كل إجابة ترى فورًا إن كانت صحيحة أم لا، مع <b>شرح الحكم</b> الصحيح.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٤.</span>
                  <span>ألوان المقاطع هي نفس ألوان دروس التجويد: المد أحمر، والغنة والإقلاب أخضر، والإخفاء والإدغام أزرق، والقلقلة سماوي، وما لا يُنطق رمادي.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٥.</span>
                  <span>كل الأسئلة من المصحف المضمّن في التطبيق — تعمل دون إنترنت.</span>
                </li>
              </ul>
            </div>

            <button
              onClick={startRound}
              data-testid="tajweed-drills-start"
              className="w-full py-4 rounded-3xl bg-primary text-primary-foreground font-arabic text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-md"
            >
              <Play className="w-5 h-5" />
              ابدأ التدريب
            </button>
          </div>
        )}

        {phase === "quiz" && q && (
          <div>
            {/* شريط التقدم والنقاط */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-arabic">
                سؤال {toArabicNum(qIndex + 1)} من {toArabicNum(ROUND_SIZE)}
              </span>
              <span className="text-sm font-arabic">
                <span className="font-bold text-primary">
                  {toArabicNum(correctCount)} إجابة صحيحة
                </span>
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${((qIndex + (pickedChoice ? 1 : 0)) / ROUND_SIZE) * 100}%` }}
              />
            </div>

            <div className="bg-card border border-border rounded-3xl p-5 mb-4">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-arabic">
                  ما حكم المقطع الملوّن؟
                </span>
                <span className="text-xs text-muted-foreground">
                  سورة {SURAHS[q.surah - 1]?.name ?? ""} — الآية {toArabicNum(q.ayah)}
                </span>
              </div>

              <div
                className="quran-text text-center leading-loose mb-5"
                style={{ fontSize: "22px" }}
                dir="rtl"
              >
                {(() => {
                  const text = QURAN_TEXT[q.surah - 1]?.[q.ayah - 1] ?? "";
                  const start = Math.max(0, Math.min(q.start, text.length));
                  const end = Math.max(start, Math.min(q.end, text.length));
                  return (
                    <>
                      {text.slice(0, start)}
                      <span className={`${RULE_CLASS[q.ruleId] ?? ""} font-bold`}>
                        {text.slice(start, end)}
                      </span>
                      {text.slice(end)}
                    </>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {q.choices.map((ruleId) => {
                  const info = TAJWEED_RULE_INFO[ruleId];
                  const isCorrect = ruleId === q.ruleId;
                  const isPicked = pickedChoice === ruleId;
                  return (
                    <button
                      key={ruleId}
                      data-testid="tajweed-drills-choice"
                      onClick={() => answer(ruleId)}
                      disabled={!!pickedChoice}
                      className={`py-3 px-2 rounded-2xl border font-arabic text-lg transition-all active:scale-95 ${
                        pickedChoice
                          ? isCorrect
                            ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                            : isPicked
                              ? "bg-red-500/15 border-red-500 text-red-700 dark:text-red-300"
                              : "bg-card border-border opacity-50"
                          : "bg-card border-border hover:border-primary/60"
                      }`}
                    >
                      {info?.name ?? ruleId}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* التغذية الراجعة الفورية */}
            {pickedChoice && (
              <div
                className={`rounded-3xl border p-4 mb-4 ${
                  pickedChoice === q.ruleId
                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700"
                    : "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {pickedChoice === q.ruleId ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  )}
                  <span className={`font-arabic text-base font-bold ${pickedChoice === q.ruleId ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>
                    {pickedChoice === q.ruleId
                      ? "أحسنت! إجابة صحيحة"
                      : "إجابة غير صحيحة"}
                  </span>
                </div>
                <div className="text-sm mb-1 font-arabic font-bold">
                  الحكم الصحيح: {TAJWEED_RULE_INFO[q.ruleId]?.name ?? q.ruleId}
                </div>
                <p className="text-sm leading-relaxed text-foreground">
                  {TAJWEED_RULE_INFO[q.ruleId]?.desc ?? ""}
                </p>
              </div>
            )}

            {pickedChoice && (
              <button
                onClick={nextQuestion}
                data-testid="tajweed-drills-next"
                className="w-full py-3.5 rounded-3xl bg-primary text-primary-foreground font-arabic text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              >
                {qIndex + 1 >= questions.length ? "عرض النتيجة" : "السؤال التالي"}
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {phase === "results" && (
          <div>
            <div className="bg-card border border-border rounded-3xl p-6 text-center mb-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                <Trophy className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h1 className="font-arabic text-2xl font-bold mb-1">انتهت الجولة!</h1>
              {isNewBest && (
                <div className="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-sm font-arabic font-bold mb-2">
                  ✦ رقم قياسي جديد!
                </div>
              )}
              <div className="font-arabic text-5xl font-bold text-primary my-3">
                {toArabicNum(correctCount)}
                <span className="text-lg text-muted-foreground"> / {toArabicNum(ROUND_SIZE)}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                أجبت صحيحاً عن {toArabicNum(correctCount)} من {toArabicNum(ROUND_SIZE)} أسئلة
              </p>
            </div>

            <div className="bg-card border border-border rounded-3xl p-4 text-center mb-5">
              <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
                <Target className="w-3.5 h-3.5" /> أفضل نتيجة
              </div>
              <div className="font-arabic text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                <bdi dir="ltr" className="tabular-nums">{best} / {ROUND_SIZE}</bdi>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={startRound}
                data-testid="tajweed-drills-again"
                className="flex-1 py-3.5 rounded-3xl bg-primary text-primary-foreground font-arabic text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
              >
                <RotateCcw className="w-5 h-5" />
                العب مجدداً
              </button>
              <Link href="/" className="flex-1">
                <button className="w-full py-3.5 rounded-3xl bg-card border border-border font-arabic text-base active:scale-[0.98] transition-all">
                  الرئيسية
                </button>
              </Link>
            </div>
          </div>
        )}

        <div className="h-8" />
      </div>
    </div>
  );
}
