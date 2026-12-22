// تحدي الحفظ (Hifz challenge quiz) — جولة من ١٠ أسئلة مختلطة من ثلاثة أنواع:
// (أ) أكمل الآية — كلمة مخفية من وسط الآية، (ب) رتّب الآيات — ثلاث آيات
// متتالية مخلوطة، (ج) ما الآية التالية؟ — اختر الآية التي تلي المعروضة.
// نص قالون عن نافع المضمّن فقط، بلا مايك وبلا إنترنت وبلا ذكاء اصطناعي.
// سلامة توليد الأسئلة: لا آية أولى من أي سورة أبداً، وسورة ٩ مستبعدة تماماً.
import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, Trophy, Play, RotateCcw,
  CheckCircle2, XCircle, Flame, ListOrdered, BookOpenText,
  ArrowLeft, Sparkles, Target,
} from "lucide-react";
import { QURAN_TEXT, getAyah } from "@/data/quran-text";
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

const STORAGE_KEY = "quran_hifz_challenge_v1";
const ROUND_SIZE = 10;

interface BestRecord {
  best: number;
  level: number;
}

function loadBest(): BestRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { best: 0, level: 1 };
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    const best = typeof parsed.best === "number" ? parsed.best : 0;
    return { best, level: levelFor(best) };
  } catch {
    return { best: 0, level: 1 };
  }
}

function saveBest(rec: BestRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
  } catch {
    // storage unavailable
  }
}

function levelFor(points: number): number {
  return Math.floor(points / 100) + 1;
}

function surahName(n: number): string {
  return SURAHS[n - 1]?.name ?? "";
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** مرجع آية عشوائي آمن: سورة ≠ ٩، وآية ≥ ٢ أبداً. */
function randomRef(excludeSurah?: number): { s: number; a: number } {
  for (;;) {
    const s = randInt(1, 114);
    if (s === 9) continue;
    if (excludeSurah !== undefined && s === excludeSurah) continue;
    const count = QURAN_TEXT[s - 1].length;
    if (count < 2) continue;
    return { s, a: randInt(2, count) };
  }
}

function ayahText(s: number, a: number): string {
  return getAyah(s, a)?.text ?? QURAN_TEXT[s - 1][a - 1] ?? "";
}

// ---------- أنواع الأسئلة ----------

interface CompleteQuestion {
  kind: "complete";
  surah: number;
  ayah: number;
  words: string[];
  hiddenIdx: number;
  choices: string[];
  correctWord: string;
}

interface OrderQuestion {
  kind: "order";
  surah: number;
  startAyah: number;
  ayahs: { a: number; text: string }[]; // بالترتيب الصحيح
  shuffled: { a: number; text: string }[];
}

interface NextQuestion {
  kind: "next";
  surah: number;
  ayah: number;
  promptText: string;
  choices: { s: number; a: number; text: string }[];
  correctIdx: number;
}

type Question = CompleteQuestion | OrderQuestion | NextQuestion;

function genComplete(): CompleteQuestion {
  for (let attempt = 0; attempt < 200; attempt++) {
    const { s, a } = randomRef();
    const words = ayahText(s, a).split(/\s+/).filter(Boolean);
    if (words.length < 4) continue;
    const hiddenIdx = randInt(1, words.length - 2);
    const correctWord = words[hiddenIdx];
    const distractors: string[] = [];
    for (let tries = 0; tries < 300 && distractors.length < 3; tries++) {
      const r = randomRef();
      const ws = ayahText(r.s, r.a).split(/\s+/).filter(Boolean);
      if (ws.length === 0) continue;
      const w = ws[randInt(0, ws.length - 1)];
      if (w === correctWord || distractors.includes(w)) continue;
      distractors.push(w);
    }
    if (distractors.length < 3) continue;
    return {
      kind: "complete",
      surah: s,
      ayah: a,
      words,
      hiddenIdx,
      choices: shuffle([correctWord, ...distractors]),
      correctWord,
    };
  }
  // احتياط نظري لا يُتوقع الوصول إليه: آية قصيرة معروفة الكلمات.
  const words = ayahText(2, 2).split(/\s+/).filter(Boolean);
  return {
    kind: "complete",
    surah: 2,
    ayah: 2,
    words,
    hiddenIdx: 1,
    choices: shuffle([words[1], "ٱلرَّحْمَٰنِ", "مَلِكِ", "ٱلصِّرَٰطَ"]),
    correctWord: words[1],
  };
}

function genOrder(): OrderQuestion {
  for (let attempt = 0; attempt < 200; attempt++) {
    const s = randInt(1, 114);
    if (s === 9) continue;
    const count = QURAN_TEXT[s - 1].length;
    if (count < 4) continue;
    const startAyah = randInt(2, count - 2);
    const ayahs = [0, 1, 2].map((k) => ({
      a: startAyah + k,
      text: ayahText(s, startAyah + k),
    }));
    const shuffled = shuffle(ayahs);
    // تأكد أن الخلط غيّر الترتيب فعلاً
    if (shuffled.every((x, i) => x.a === ayahs[i].a)) continue;
    return { kind: "order", surah: s, startAyah, ayahs, shuffled };
  }
  const ayahs = [2, 3, 4].map((a) => ({ a, text: ayahText(2, a) }));
  return { kind: "order", surah: 2, startAyah: 2, ayahs, shuffled: shuffle(ayahs) };
}

function genNext(): NextQuestion {
  for (let attempt = 0; attempt < 200; attempt++) {
    const { s, a } = randomRef();
    const count = QURAN_TEXT[s - 1].length;
    if (a >= count) continue; // ليست الأخيرة في سورتها
    const correct = { s, a: a + 1, text: ayahText(s, a + 1) };
    const distractors: { s: number; a: number; text: string }[] = [];
    for (let tries = 0; tries < 300 && distractors.length < 3; tries++) {
      const r = randomRef(s);
      const text = ayahText(r.s, r.a);
      if (text === correct.text || distractors.some((d) => d.text === text)) continue;
      distractors.push({ s: r.s, a: r.a, text });
    }
    if (distractors.length < 3) continue;
    const choices = shuffle([correct, ...distractors]);
    return {
      kind: "next",
      surah: s,
      ayah: a,
      promptText: ayahText(s, a),
      choices,
      correctIdx: choices.findIndex((c) => c.text === correct.text),
    };
  }
  const correct = { s: 2, a: 3, text: ayahText(2, 3) };
  const choices = shuffle([
    correct,
    { s: 3, a: 2, text: ayahText(3, 2) },
    { s: 5, a: 2, text: ayahText(5, 2) },
    { s: 7, a: 2, text: ayahText(7, 2) },
  ]);
  return {
    kind: "next",
    surah: 2,
    ayah: 2,
    promptText: ayahText(2, 2),
    choices,
    correctIdx: choices.findIndex((c) => c.text === correct.text),
  };
}

function genRound(): Question[] {
  const kinds = shuffle([
    "complete", "complete", "complete", "complete",
    "order", "order", "order",
    "next", "next", "next",
  ] as const);
  return kinds.map((k) =>
    k === "complete" ? genComplete() : k === "order" ? genOrder() : genNext(),
  );
}

type Phase = "start" | "quiz" | "results";

interface Feedback {
  correct: boolean;
  earned: number;
  bonus: boolean;
  correctText: string;
}

export default function HifzChallengePage({ darkMode, toggleDarkMode }: Props) {
  const [phase, setPhase] = useState<Phase>("start");
  const [bestRec, setBestRec] = useState<BestRecord>(loadBest);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pickedChoice, setPickedChoice] = useState<number | null>(null);
  const [pickedOrder, setPickedOrder] = useState<number[]>([]);
  const [isNewBest, setIsNewBest] = useState(false);

  const q = questions[qIndex];
  const level = levelFor(Math.max(bestRec.best, score));

  const startRound = () => {
    setQuestions(genRound());
    setQIndex(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setFeedback(null);
    setPickedChoice(null);
    setPickedOrder([]);
    setIsNewBest(false);
    setPhase("quiz");
  };

  const applyAnswer = (correct: boolean, correctText: string) => {
    const newStreak = correct ? streak + 1 : 0;
    const bonus = correct && newStreak >= 3;
    const earned = correct ? 10 + (bonus ? 5 : 0) : 0;
    setScore((s) => s + earned);
    setStreak(newStreak);
    if (correct) setCorrectCount((c) => c + 1);
    setFeedback({ correct, earned, bonus, correctText });
  };

  const answerChoice = (idx: number) => {
    if (!q || feedback) return;
    if (q.kind === "complete") {
      setPickedChoice(idx);
      const correct = q.choices[idx] === q.correctWord;
      applyAnswer(correct, q.words.join(" "));
    } else if (q.kind === "next") {
      setPickedChoice(idx);
      const correct = idx === q.correctIdx;
      applyAnswer(correct, q.choices[q.correctIdx].text);
    }
  };

  const tapOrderCard = (shuffledIdx: number) => {
    if (!q || q.kind !== "order" || feedback) return;
    if (pickedOrder.includes(shuffledIdx)) return;
    const next = [...pickedOrder, shuffledIdx];
    setPickedOrder(next);
    if (next.length === 3) {
      const pickedAyahs = next.map((i) => q.shuffled[i].a);
      const correct = pickedAyahs.every((a, i) => a === q.ayahs[i].a);
      const correctText = q.ayahs.map((x) => x.text).join(" ");
      applyAnswer(correct, correctText);
    }
  };

  const nextQuestion = () => {
    setFeedback(null);
    setPickedChoice(null);
    setPickedOrder([]);
    if (qIndex + 1 >= questions.length) {
      finishRound();
    } else {
      setQIndex((i) => i + 1);
    }
  };

  const finishRound = () => {
    if (score > bestRec.best) {
      const rec = { best: score, level: levelFor(score) };
      saveBest(rec);
      setBestRec(rec);
      setIsNewBest(true);
    }
    setPhase("results");
  };

  const questionLabel = (kind: Question["kind"]): string =>
    kind === "complete" ? "أكمل الآية" : kind === "order" ? "رتّب الآيات" : "ما الآية التالية؟";

  return (
    <div className="min-h-screen bg-background" data-testid="hifz-challenge-page">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-base text-primary flex items-center justify-center gap-1.5">
              <Trophy className="w-5 h-5" /> تحدي الحفظ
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
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 flex items-center justify-center mb-3">
                <Trophy className="w-8 h-8 text-amber-500" />
              </div>
              <h1 className="font-arabic text-2xl font-bold mb-2">تحدي الحفظ</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                اختبر حفظك في جولة من {toArabicNum(ROUND_SIZE)} أسئلة مختلطة من القرآن الكريم —
                برواية قالون عن نافع. بلا مايك وبلا إنترنت.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-card border border-border rounded-3xl p-4 text-center">
                <div className="text-xs text-muted-foreground mb-1">أفضل نتيجة</div>
                <div className="font-arabic text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {statNum(bestRec.best)}
                </div>
              </div>
              <div className="bg-card border border-border rounded-3xl p-4 text-center">
                <div className="text-xs text-muted-foreground mb-1">المستوى</div>
                <div className="font-arabic text-2xl font-bold text-primary">
                  {toArabicNum(bestRec.level)}
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-3xl p-5 mb-5">
              <div className="font-arabic text-base font-bold mb-3 flex items-center gap-2">
                <BookOpenText className="w-5 h-5 text-primary" /> كيف تلعب؟
              </div>
              <ul className="space-y-2.5 text-sm leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">١.</span>
                  <span><b>أكمل الآية:</b> كلمة مخفية من وسط الآية — اختر الكلمة الصحيحة من أربع.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٢.</span>
                  <span><b>رتّب الآيات:</b> ثلاث آيات متتالية مخلوطة — المسها بالترتيب الصحيح.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">٣.</span>
                  <span><b>ما الآية التالية؟</b> اختر الآية التي تأتي بعد الآية المعروضة.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <span>كل إجابة صحيحة <b>١٠ نقاط</b>، و<b>٥ نقاط إضافية</b> عند ثلاث إجابات صحيحة متتالية أو أكثر.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>كل ١٠٠ نقطة ترفعك مستوىً جديداً: المستوى = مجموع النقاط ÷ ١٠٠ + ١.</span>
                </li>
              </ul>
            </div>

            <button
              onClick={startRound}
              data-testid="hifz-challenge-start"
              className="w-full py-4 rounded-3xl bg-primary text-primary-foreground font-arabic text-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-md"
            >
              <Play className="w-5 h-5" />
              ابدأ التحدي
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
              <span className="text-sm font-arabic flex items-center gap-3">
                {streak >= 2 && (
                  <span className="flex items-center gap-1 text-orange-500 font-bold">
                    <Flame className="w-4 h-4" />
                    {toArabicNum(streak)} متتالية
                  </span>
                )}
                <span className="font-bold text-primary">{toArabicNum(score)} نقطة</span>
                <span className="text-muted-foreground">المستوى {toArabicNum(level)}</span>
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${((qIndex + (feedback ? 1 : 0)) / ROUND_SIZE) * 100}%` }}
              />
            </div>

            <div className="bg-card border border-border rounded-3xl p-5 mb-4">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-arabic">
                  {questionLabel(q.kind)}
                </span>
                <span className="text-xs text-muted-foreground">
                  سورة {surahName(q.surah)}
                </span>
              </div>

              {q.kind === "complete" && (
                <>
                  <div className="quran-text text-center leading-loose mb-5" style={{ fontSize: "22px" }} dir="rtl">
                    {q.words.map((w, i) => (
                      <span key={i}>
                        {i === q.hiddenIdx ? (
                          <span className="inline-block mx-1 px-3 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40 font-bold">
                            ……
                          </span>
                        ) : (
                          <span className="mx-0.5">{w}</span>
                        )}{" "}
                      </span>
                    ))}
                  </div>
                  <div className="text-sm text-muted-foreground text-center mb-3">ما الكلمة المخفية؟</div>
                  <div className="grid grid-cols-2 gap-2">
                    {q.choices.map((c, i) => {
                      const isCorrect = c === q.correctWord;
                      const isPicked = pickedChoice === i;
                      return (
                        <button
                          key={i}
                          data-testid="hifz-challenge-choice"
                          onClick={() => answerChoice(i)}
                          disabled={!!feedback}
                          className={`py-3 px-2 rounded-2xl border text-lg transition-all active:scale-95 ${
                            feedback
                              ? isCorrect
                                ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                                : isPicked
                                  ? "bg-red-500/15 border-red-500 text-red-700 dark:text-red-300"
                                  : "bg-card border-border opacity-50"
                              : "bg-card border-border hover:border-primary/60"
                          }`}
                          style={{ fontFamily: "'Uthman Taha', 'Amiri Quran', serif" }}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {q.kind === "order" && (
                <>
                  <div className="text-sm text-muted-foreground text-center mb-3">
                    المس الآيات بالترتيب الصحيح — من سورة {surahName(q.surah)}
                  </div>
                  {/* ترتيبك حتى الآن */}
                  <div className="min-h-[3.5rem] bg-primary/5 border border-primary/20 rounded-2xl p-3 mb-4">
                    {pickedOrder.length === 0 ? (
                      <div className="text-center text-sm text-muted-foreground py-2">
                        ترتيبك سيظهر هنا…
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {pickedOrder.map((si, pos) => (
                          <div key={si} className="flex items-start gap-2 text-sm">
                            <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                              {toArabicNum(pos + 1)}
                            </span>
                            <span className="quran-text leading-relaxed" style={{ fontSize: "18px" }} dir="rtl">
                              {q.shuffled[si].text}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    {q.shuffled.map((item, i) => {
                      const picked = pickedOrder.includes(i);
                      const pos = pickedOrder.indexOf(i);
                      const isCorrectPos =
                        feedback && pickedOrder[pos] !== undefined && q.ayahs[pos].a === item.a;
                      return (
                        <button
                          key={i}
                          data-testid="hifz-challenge-order-card"
                          onClick={() => tapOrderCard(i)}
                          disabled={!!feedback || picked}
                          className={`w-full text-right p-3 rounded-2xl border transition-all active:scale-[0.98] flex items-start gap-2 ${
                            feedback
                              ? picked && isCorrectPos
                                ? "bg-emerald-500/15 border-emerald-500"
                                : picked
                                  ? "bg-red-500/15 border-red-500"
                                  : "bg-card border-border opacity-60"
                              : picked
                                ? "bg-primary/10 border-primary/50 opacity-60"
                                : "bg-card border-border hover:border-primary/60"
                          }`}
                        >
                          {picked && (
                            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0 mt-1">
                              {toArabicNum(pos + 1)}
                            </span>
                          )}
                          <span className="quran-text leading-relaxed flex-1" style={{ fontSize: "19px" }} dir="rtl">
                            {item.text}
                          </span>
                          {feedback && picked && (
                            isCorrectPos ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-1" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                            )
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {!feedback && pickedOrder.length > 0 && (
                    <button
                      onClick={() => setPickedOrder([])}
                      className="mt-3 w-full py-2.5 rounded-2xl bg-card border border-border text-sm font-arabic flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      إعادة الترتيب
                    </button>
                  )}
                </>
              )}

              {q.kind === "next" && (
                <>
                  <div className="quran-text text-center leading-loose mb-2" style={{ fontSize: "22px" }} dir="rtl">
                    {q.promptText}
                  </div>
                  <div className="text-xs text-muted-foreground text-center mb-4">
                    سورة {surahName(q.surah)} — الآية {toArabicNum(q.ayah)}
                  </div>
                  <div className="text-sm text-muted-foreground text-center mb-3">ما الآية التي تأتي بعدها؟</div>
                  <div className="space-y-2">
                    {q.choices.map((c, i) => {
                      const isCorrect = i === q.correctIdx;
                      const isPicked = pickedChoice === i;
                      return (
                        <button
                          key={i}
                          data-testid="hifz-challenge-choice"
                          onClick={() => answerChoice(i)}
                          disabled={!!feedback}
                          className={`w-full text-right p-3 rounded-2xl border transition-all active:scale-[0.98] ${
                            feedback
                              ? isCorrect
                                ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                                : isPicked
                                  ? "bg-red-500/15 border-red-500 text-red-700 dark:text-red-300"
                                  : "bg-card border-border opacity-50"
                              : "bg-card border-border hover:border-primary/60"
                          }`}
                        >
                          <span className="quran-text leading-relaxed" style={{ fontSize: "19px" }} dir="rtl">
                            {c.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* التغذية الراجعة الفورية */}
            {feedback && (
              <div
                className={`rounded-3xl border p-4 mb-4 ${
                  feedback.correct
                    ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700"
                    : "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  {feedback.correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  )}
                  <span className={`font-arabic text-base font-bold ${feedback.correct ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>
                    {feedback.correct
                      ? `أحسنت! +${toArabicNum(feedback.earned)} نقطة${feedback.bonus ? " (منها ٥ نقاط مكافأة سلسلة)" : ""}`
                      : "إجابة غير صحيحة"}
                  </span>
                </div>
                <div className="text-sm mb-1 font-arabic font-bold">الإجابة الصحيحة:</div>
                {q.kind === "order" ? (
                  <div className="space-y-1.5">
                    {q.ayahs.map((x) => (
                      <div key={x.a} className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground shrink-0">الآية {toArabicNum(x.a)}:</span>
                        <span className="quran-text leading-relaxed" style={{ fontSize: "18px" }} dir="rtl">
                          {x.text}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="quran-text leading-loose" style={{ fontSize: "19px" }} dir="rtl">
                    {feedback.correctText}
                  </div>
                )}
                <div className="text-xs text-muted-foreground mt-2">
                  سورة {surahName(q.surah)}
                  {q.kind === "complete" && <> — الآية {toArabicNum(q.ayah)}</>}
                  {q.kind === "next" && <> — الآية {toArabicNum(q.ayah + 1)}</>}
                  {q.kind === "order" && <> — الآيات {toArabicNum(q.startAyah)}–{toArabicNum(q.startAyah + 2)}</>}
                </div>
              </div>
            )}

            {feedback && (
              <button
                onClick={nextQuestion}
                data-testid="hifz-challenge-next"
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
              <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 flex items-center justify-center mb-3">
                <Trophy className="w-8 h-8 text-amber-500" />
              </div>
              <h1 className="font-arabic text-2xl font-bold mb-1">انتهت الجولة!</h1>
              {isNewBest && (
                <div className="inline-block px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-sm font-arabic font-bold mb-2">
                  🎉 رقم قياسي جديد!
                </div>
              )}
              <div className="font-arabic text-5xl font-bold text-primary my-3">
                {toArabicNum(score)}
                <span className="text-lg text-muted-foreground"> نقطة</span>
              </div>
              <p className="text-sm text-muted-foreground">
                أجبت صحيحاً عن {toArabicNum(correctCount)} من {toArabicNum(ROUND_SIZE)} أسئلة
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-card border border-border rounded-3xl p-4 text-center">
                <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
                  <Target className="w-3.5 h-3.5" /> أفضل نتيجة
                </div>
                <div className="font-arabic text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {statNum(bestRec.best)}
                </div>
              </div>
              <div className="bg-card border border-border rounded-3xl p-4 text-center">
                <div className="text-xs text-muted-foreground mb-1">المستوى</div>
                <div className="font-arabic text-2xl font-bold text-primary">
                  {toArabicNum(levelFor(Math.max(bestRec.best, score)))}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={startRound}
                data-testid="hifz-challenge-again"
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
