// اختبار الكتابة من الحفظ (1.0.121) — اكتب الآية من حفظك ثم صحّحها
// كلمةً كلمةً مقابل النص المضمّن (قالون عن نافع فقط)، والنص مخفي
// حتى تضغط «تحقّق». بلا مايك وبلا إنترنت وبلا ذكاء اصطناعي.
// سلامة النص: كل نص قرآني هنا يأتي من getAyah / displayAyahText —
// لا يُكتب أي نص قرآني يدوياً في هذا الملف أبداً.
import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, Trophy, CheckCircle2, XCircle,
  PenLine, Lightbulb, Shuffle, ArrowLeft, RotateCcw,
  BookOpenText, Target, Eye, Eraser,
} from "lucide-react";
import {
  QURAN_TEXT, getAyah, displayAyahText, splitAyahBasmala, normalizeArabic,
} from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function statNum(n: number): string {
  return n === 0 ? "0" : toArabicNum(n);
}
function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

const STORAGE_KEY = "quran_writing_test_v1";

// النطاق الافتراضي: جزء عمّ (السور ٧٨–١١٤) — سور قصيرة مناسبة للكتابة.
type Scope = "juz30" | "all";

interface BestRecord {
  /** أكثر عدد آيات كاملة صحيحة في جلسة واحدة. */
  bestPerfect: number;
  /** أكثر عدد كلمات صحيحة في آية واحدة. */
  bestSingle: number;
}

function loadBest(): BestRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestPerfect: 0, bestSingle: 0 };
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    return {
      bestPerfect: typeof parsed.bestPerfect === "number" ? parsed.bestPerfect : 0,
      bestSingle: typeof parsed.bestSingle === "number" ? parsed.bestSingle : 0,
    };
  } catch {
    return { bestPerfect: 0, bestSingle: 0 };
  }
}

function saveBest(rec: BestRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
  } catch {
    // storage unavailable
  }
}

function surahName(n: number): string {
  return SURAHS[n - 1]?.name ?? "";
}

function ayahCount(s: number): number {
  return QURAN_TEXT[s - 1]?.length ?? SURAHS[s - 1]?.numberOfAyahs ?? 0;
}

function scopeSurahs(scope: Scope): number[] {
  const all: number[] = [];
  for (let s = 1; s <= 114; s++) all.push(s);
  return scope === "juz30" ? all.filter((s) => s >= 78) : all;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function randomRef(scope: Scope): { s: number; a: number } {
  const surahs = scopeSurahs(scope);
  const s = surahs[randInt(0, surahs.length - 1)];
  return { s, a: randInt(1, ayahCount(s)) };
}

// ---------- المقارنة ----------

// كلمات الآية المتوقَّعة (نص العرض فقط — البسملة مستبعدة من آية ١
// ما عدا ١:١، وعلامات الوقف مثل ۩ مستبعدة لأنها ليست كلمات).
function expectedWords(s: number, a: number): string[] {
  const raw = getAyah(s, a)?.text ?? "";
  const display = displayAyahText(s, a, raw);
  return display.split(/\s+/).filter((w) => normalizeArabic(w) !== "");
}

// هل تحمل آية ١ من هذه السورة بسملةً مستبعدة؟ (تُعرض ملاحظة للمستخدم)
function hasStrippedBasmala(s: number, a: number): boolean {
  const raw = getAyah(s, a)?.text ?? "";
  return splitAyahBasmala(s, a, raw).basmala;
}

// تطبيع كلمة للتحقق: التشكيل يُهمل، وأشكال الألف/الياء/التاء المربوطة
// تُتوحّد، و«السماء»/«هؤلاء» القالونية تُطابِق الإملاء الحديث.
// - جهة النص المضمّن: applyDaggerFixes=true (الألف الخنجرية حرفٌ في
//   بعض الكلمات وزخرفٌ في غيرها — يصحّحها جدول DAGGER_ALIF_FIXES).
// - جهة ما يكتبه المستخدم: applyDaggerFixes=false (يكتب بالإملاء
//   الحديث أصلاً — نفس التمييز الذي يستعمله البحث في quran-text.ts).
// - forSearch=true على الجهتين: يرمّم الهمزة القالونية في «السما۟»
//   ونحوها، فتطابق «السماء» التي يكتبها المستخدم.
function normExpected(w: string): string {
  return normalizeArabic(w, true, false, true);
}

function normTyped(w: string): string {
  const cleaned = w.replace(/[.,،؛؟!؟()«»""''…\-—]/g, "");
  return normalizeArabic(cleaned, false, false, true);
}

type AlignOp =
  | { kind: "match"; expectedIdx: number; typedIdx: number }
  | { kind: "miss"; expectedIdx: number }
  | { kind: "extra"; typedIdx: number };

// مطابقة بمحاذاة LCS على الكلمات المطبَّعة: إن نسي المستخدم كلمةً
// في الوسط لا تنزاح كل الكلمات بعدها فتُحسب خطأً — الكلمة المنسية
// وحدها تُحسب مفقودة، والزائدة وحدها تُحسب زائدة.
function alignWords(expectedNorm: string[], typedNorm: string[]): AlignOp[] {
  const n = expectedNorm.length;
  const m = typedNorm.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] =
        expectedNorm[i - 1] === typedNorm[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const ops: AlignOp[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expectedNorm[i - 1] === typedNorm[j - 1]) {
      ops.push({ kind: "match", expectedIdx: i - 1, typedIdx: j - 1 });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.push({ kind: "extra", typedIdx: j - 1 });
      j--;
    } else {
      ops.push({ kind: "miss", expectedIdx: i - 1 });
      i--;
    }
  }
  return ops.reverse();
}

interface CheckResult {
  ops: AlignOp[];
  correct: number;
  total: number;
  extras: number;
  perfect: boolean;
  revealedOnly: boolean;
}

export default function WritingTestPage({ darkMode, toggleDarkMode }: Props) {
  const [scope, setScope] = useState<Scope>("juz30");
  const [surah, setSurah] = useState(112);
  const [ayah, setAyah] = useState(1);
  const [input, setInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [bestRec, setBestRec] = useState<BestRecord>(loadBest);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [sessionAyahs, setSessionAyahs] = useState(0);
  const [sessionPerfect, setSessionPerfect] = useState(0);

  const expected = useMemo(() => expectedWords(surah, ayah), [surah, ayah]);
  const expectedNorm = useMemo(() => expected.map(normExpected), [expected]);
  const strippedBasmala = useMemo(
    () => hasStrippedBasmala(surah, ayah),
    [surah, ayah],
  );
  const count = ayahCount(surah);
  const surahOptions = useMemo(() => scopeSurahs(scope), [scope]);

  const goTo = (s: number, a: number) => {
    setSurah(s);
    setAyah(a);
    setInput("");
    setShowHint(false);
    setResult(null);
  };

  const changeScope = (next: Scope) => {
    setScope(next);
    const first = next === "juz30" ? 112 : 1;
    goTo(first, 1);
  };

  const changeSurah = (s: number) => goTo(s, 1);

  const checkAnswer = () => {
    if (result || !input.trim()) return;
    const typedWords = input
      .split(/\s+/)
      .filter((w) => normTyped(w) !== "");
    const typedNorm = typedWords.map(normTyped);
    const ops = alignWords(expectedNorm, typedNorm);
    const correct = ops.filter((o) => o.kind === "match").length;
    const extras = ops.filter((o) => o.kind === "extra").length;
    const perfect = correct === expected.length && extras === 0;
    const newSessionCorrect = sessionCorrect + correct;
    const newSessionTotal = sessionTotal + expected.length;
    const newSessionPerfect = sessionPerfect + (perfect ? 1 : 0);
    setSessionCorrect(newSessionCorrect);
    setSessionTotal(newSessionTotal);
    setSessionAyahs((c) => c + 1);
    setSessionPerfect(newSessionPerfect);
    const newBest: BestRecord = {
      bestPerfect: Math.max(bestRec.bestPerfect, newSessionPerfect),
      bestSingle: Math.max(bestRec.bestSingle, correct),
    };
    if (
      newBest.bestPerfect !== bestRec.bestPerfect ||
      newBest.bestSingle !== bestRec.bestSingle
    ) {
      saveBest(newBest);
      setBestRec(newBest);
    }
    setResult({
      ops,
      correct,
      total: expected.length,
      extras,
      perfect,
      revealedOnly: false,
    });
  };

  // كشف الآية دون احتسابها في نتيجة الجلسة.
  const revealAnswer = () => {
    if (result) return;
    const ops: AlignOp[] = expected.map((_, i) => ({
      kind: "miss",
      expectedIdx: i,
    }));
    setResult({
      ops,
      correct: 0,
      total: expected.length,
      extras: 0,
      perfect: false,
      revealedOnly: true,
    });
  };

  const retrySameAyah = () => {
    setInput("");
    setShowHint(false);
    setResult(null);
  };

  const nextAyah = () => {
    if (ayah < count) {
      goTo(surah, ayah + 1);
    } else {
      const idx = surahOptions.indexOf(surah);
      const nextSurah = surahOptions[(idx + 1) % surahOptions.length];
      goTo(nextSurah, 1);
    }
  };

  const randomAyah = () => {
    const r = randomRef(scope);
    goTo(r.s, r.a);
  };

  const newSession = () => {
    setSessionCorrect(0);
    setSessionTotal(0);
    setSessionAyahs(0);
    setSessionPerfect(0);
    retrySameAyah();
  };

  const sessionPct =
    sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0;
  const resultPct =
    result && !result.revealedOnly && result.total > 0
      ? Math.round((result.correct / result.total) * 100)
      : 0;

  // كلمات ما كتبه المستخدم مرتّبة كما كتبها، ملوّنة حسب المحاذاة.
  const typedWords = useMemo(() => {
    if (!result) return [] as { word: string; ok: boolean }[];
    const raw = input.split(/\s+/).filter((w) => normTyped(w) !== "");
    const okByIdx = new Set<number>();
    for (const op of result.ops) {
      if (op.kind === "match") okByIdx.add(op.typedIdx);
    }
    return raw.map((word, i) => ({ word, ok: okByIdx.has(i) }));
  }, [result, input]);

  // كلمات الآية الصحيحة ملوّنة: أخضر ما أصبته، أحمر ما فاتك.
  const expectedMarks = useMemo(() => {
    if (!result) return [] as { word: string; ok: boolean }[];
    const matched = new Set<number>();
    for (const op of result.ops) {
      if (op.kind === "match") matched.add(op.expectedIdx);
    }
    return expected.map((word, i) => ({ word, ok: matched.has(i) }));
  }, [result, expected]);

  return (
    <div className="min-h-screen bg-background" data-testid="writing-test-page">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-base text-primary flex items-center justify-center gap-1.5">
              <PenLine className="w-5 h-5" /> اختبار الكتابة من الحفظ
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* نتيجة الجلسة */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-card border border-border rounded-3xl p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1">كلمات صحيحة</div>
            <div className="font-arabic text-xl font-bold text-primary">
              <bdi dir="ltr" className="tabular-nums">{sessionCorrect} / {sessionTotal}</bdi>
            </div>
          </div>
          <div className="bg-card border border-border rounded-3xl p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1">آيات كاملة</div>
            <div className="font-arabic text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {statNum(sessionPerfect)} من {statNum(sessionAyahs)}
            </div>
          </div>
          <div className="bg-card border border-border rounded-3xl p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> أفضل جلسة
            </div>
            <div className="font-arabic text-xl font-bold text-amber-600 dark:text-amber-400">
              {statNum(bestRec.bestPerfect)} آية كاملة
            </div>
          </div>
        </div>

        {/* اختيار السورة والآية */}
        <div className="bg-card border border-border rounded-3xl p-5 mb-4">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => changeScope("juz30")}
              className={`flex-1 py-2.5 rounded-full text-sm font-arabic transition-colors ${
                scope === "juz30"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground"
              }`}
            >
              جزء عمّ (<bdi dir="ltr">78–114</bdi>)
            </button>
            <button
              onClick={() => changeScope("all")}
              className={`flex-1 py-2.5 rounded-full text-sm font-arabic transition-colors ${
                scope === "all"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground"
              }`}
            >
              كل السور
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-muted-foreground font-arabic block mb-1">السورة</span>
              <select
                value={surah}
                data-testid="writing-test-surah"
                onChange={(e) => changeSurah(Number(e.target.value))}
                className="w-full py-2.5 px-3 rounded-2xl bg-background border border-border font-arabic text-base"
              >
                {surahOptions.map((s) => (
                  <option key={s} value={s}>
                    {toArabicNum(s)} — {surahName(s)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-muted-foreground font-arabic block mb-1">الآية</span>
              <select
                value={ayah}
                data-testid="writing-test-ayah"
                onChange={(e) => goTo(surah, Number(e.target.value))}
                className="w-full py-2.5 px-3 rounded-2xl bg-background border border-border font-arabic text-base"
              >
                {Array.from({ length: count }, (_, i) => i + 1).map((a) => (
                  <option key={a} value={a}>
                    الآية {toArabicNum(a)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            onClick={randomAyah}
            data-testid="writing-test-random"
            className="mt-3 w-full py-2.5 rounded-2xl bg-card border border-border text-sm font-arabic flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
          >
            <Shuffle className="w-4 h-4" />
            آية عشوائية
          </button>
        </div>

        {/* بطاقة الآية المطلوبة — النص مخفي */}
        <div className="bg-card border border-border rounded-3xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <BookOpenText className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">
              سورة {surahName(surah)} — الآية {toArabicNum(ayah)}
            </span>
            <span className="text-xs text-muted-foreground mr-auto">
              {toArabicNum(expected.length)} كلمة
            </span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            اكتب الآية من حفظك في المربع أدناه دون النظر إلى المصحف.
            التشكيل غير مطلوب — يكفي أن تكتب الكلمات صحيحة.
            {strippedBasmala && " البسملة ليست جزءاً من الآية، فلا تكتبها."}
          </p>

          <button
            onClick={() => setShowHint((v) => !v)}
            className="py-2 px-3 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-sm font-arabic flex items-center gap-1.5"
          >
            <Lightbulb className="w-4 h-4" />
            {showHint ? "إخفاء التلميح" : "تلميح: أول كلمة"}
          </button>
          {showHint && expected.length > 0 && (
            <div className="mt-3 text-center">
              <span className="text-xs text-muted-foreground block mb-1">تبدأ الآية بـ:</span>
              <span
                className="quran-text inline-block px-4 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-500/30"
                style={{ fontSize: "22px" }}
                dir="rtl"
              >
                {expected[0]}
              </span>
            </div>
          )}
        </div>

        {/* حقل الكتابة */}
        <div className="bg-card border border-border rounded-3xl p-5 mb-4">
          <textarea
            value={input}
            data-testid="writing-test-input"
            onChange={(e) => setInput(e.target.value)}
            disabled={!!result}
            dir="rtl"
            lang="ar"
            rows={4}
            placeholder="اكتب الآية من حفظك هنا…"
            className="w-full p-3 rounded-2xl bg-background border border-border font-arabic leading-loose resize-y disabled:opacity-70"
            style={{ fontSize: "20px" }}
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={checkAnswer}
              data-testid="writing-test-check"
              disabled={!!result || !input.trim()}
              className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-arabic text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <CheckCircle2 className="w-5 h-5" />
              تحقّق من كتابتي
            </button>
            {!result && (
              <button
                onClick={revealAnswer}
                className="py-3 px-4 rounded-2xl bg-card border border-border font-arabic text-sm flex items-center gap-1.5 active:scale-[0.98] transition-all"
              >
                <Eye className="w-4 h-4" />
                إظهار الآية
              </button>
            )}
            {result && (
              <button
                onClick={retrySameAyah}
                className="py-3 px-4 rounded-2xl bg-card border border-border font-arabic text-sm flex items-center gap-1.5 active:scale-[0.98] transition-all"
              >
                <Eraser className="w-4 h-4" />
                أعد الكتابة
              </button>
            )}
          </div>
        </div>

        {/* النتيجة */}
        {result && (
          <div className="mb-4">
            <div
              className={`rounded-3xl border p-5 mb-4 ${
                result.revealedOnly
                  ? "bg-card border-border"
                  : result.perfect
                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700"
                    : "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {result.revealedOnly ? (
                  <Eye className="w-5 h-5 text-muted-foreground" />
                ) : result.perfect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                )}
                <span className="font-arabic text-lg font-bold">
                  {result.revealedOnly
                    ? "هذه الآية الصحيحة — لم تُحتسب في الجلسة"
                    : result.perfect
                      ? "ممتاز! كتبتَ الآية كاملة صحيحة"
                      : `أصبتَ ${toArabicNum(result.correct)} من ${toArabicNum(result.total)} كلمة (${resultPct}٪)`}
                </span>
              </div>
              {sessionTotal > 0 && (
                <div className="text-sm text-muted-foreground font-arabic">
                  نتيجة الجلسة حتى الآن: <bdi dir="ltr" className="tabular-nums">{sessionCorrect} / {sessionTotal}</bdi> كلمة
                  ({sessionPct}٪) — {toArabicNum(sessionPerfect)} آية كاملة
                </div>
              )}
            </div>

            {/* ما كتبتَ — كلمة كلمة */}
            {!result.revealedOnly && typedWords.length > 0 && (
              <div className="bg-card border border-border rounded-3xl p-5 mb-4">
                <div className="font-arabic text-base font-bold mb-3">ما كتبتَ:</div>
                <div className="leading-loose" dir="rtl">
                  {typedWords.map((t, i) => (
                    <span
                      key={i}
                      className={`inline-block mx-0.5 my-0.5 px-2 py-0.5 rounded-lg border ${
                        t.ok
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/10 border-red-500/40 text-red-700 dark:text-red-300 line-through"
                      }`}
                      style={{ fontSize: "19px", fontFamily: "'Uthman Taha', 'Amiri Quran', serif" }}
                    >
                      {t.word}
                    </span>
                  ))}
                  {result.extras > 0 && (
                    <div className="text-xs text-muted-foreground mt-2">
                      الكلمات المشطوبة بالأحمر زائدة أو في غير موضعها.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* الآية الصحيحة */}
            <div className="bg-card border border-border rounded-3xl p-5 mb-4">
              <div className="font-arabic text-base font-bold mb-3 flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                الآية الصحيحة:
              </div>
              <div className="leading-loose mb-3" dir="rtl">
                {expectedMarks.map((t, i) => (
                  <span
                    key={i}
                    className={`inline-block mx-0.5 my-0.5 px-1.5 py-0.5 rounded-lg ${
                      result.revealedOnly || t.ok
                        ? ""
                        : "bg-red-500/15 text-red-700 dark:text-red-300 underline decoration-red-500"
                    }`}
                    style={{ fontSize: "20px", fontFamily: "'Uthman Taha', 'Amiri Quran', serif" }}
                  >
                    {t.word}
                  </span>
                ))}
              </div>
              <div className="quran-text text-center leading-loose border-t border-border pt-3" style={{ fontSize: "22px" }} dir="rtl">
                {displayAyahText(surah, ayah, getAyah(surah, ayah)?.text ?? "")}
              </div>
              <div className="text-xs text-muted-foreground text-center mt-2">
                سورة {surahName(surah)} — الآية {toArabicNum(ayah)} — رواية قالون عن نافع
              </div>
            </div>

            <button
              onClick={nextAyah}
              data-testid="writing-test-next"
              className="w-full py-3.5 rounded-3xl bg-primary text-primary-foreground font-arabic text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              الآية التالية
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        )}

        <button
          onClick={newSession}
          className="w-full py-3 rounded-3xl bg-card border border-border font-arabic text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          جلسة جديدة (تصفير نتيجة الجلسة)
        </button>

        <div className="h-8" />
      </div>
    </div>
  );
}
