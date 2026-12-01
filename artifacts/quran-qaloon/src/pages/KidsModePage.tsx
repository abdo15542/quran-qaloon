import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, Star, ChevronRight, ChevronLeft,
  BookOpen, Sparkles, RotateCcw, Eye, PartyPopper, Home,
} from "lucide-react";
import { QURAN_TEXT, BASMALA, displayAyahText } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";
import { JUZ_STARTS } from "@/data/juz";

// وضع الأطفال — جزء عمّ (الجزء ٣٠) فقط: قراءة آية آية ولعبة حفظ
// بالكشف عن الكلمات، بلا صوت وبلا إنترنت وبلا ذكاء اصطناعي.
// كل النصوص من المصحف المضمّن (رواية قالون عن نافع) — لا يُكتب نص قرآني يدًا.

const STARS_KEY = "quran_kids_stars_v1";

// بداية الجزء ٣٠ من جدول الأجزاء (سورة ٧٨) — فإن تغيّر الجدول تبعته الصفحة.
const JUZ30_START = JUZ_STARTS.find((j) => j.number === 30)?.startSurah ?? 78;
const KIDS_SURAHS = SURAHS.filter((s) => s.number >= JUZ30_START && s.number <= 114);
const TOTAL_SURAHS = KIDS_SURAHS.length; // ٣٧ سورة (٧٨–١١٤)

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function loadStars(): number[] {
  try {
    const raw = localStorage.getItem(STARS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.filter((n): n is number => typeof n === "number");
  } catch {
    return [];
  }
}

function saveStars(stars: number[]) {
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(stars));
  } catch {
    // storage unavailable
  }
}

interface KidsModePageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function KidsModePage({ darkMode, toggleDarkMode }: KidsModePageProps) {
  const [stars, setStars] = useState<number[]>(() => loadStars());
  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  // رقم الآية الحالية (١-based) داخل السورة المختارة
  const [ayahNumber, setAyahNumber] = useState(1);
  // كم كلمة كُشفت من الآية الحالية
  const [revealedCount, setRevealedCount] = useState(0);
  // الآيات التي أُكمل كشفها في السورة الحالية (أرقام ١-based)
  const [revealedAyahs, setRevealedAyahs] = useState<Set<number>>(new Set());
  // ظهرت للتو نجمة جديدة في هذه الجلسة؟
  const [justEarnedStar, setJustEarnedStar] = useState(false);

  const surah = selectedSurah !== null ? SURAHS[selectedSurah - 1] : null;
  const ayahs = selectedSurah !== null ? QURAN_TEXT[selectedSurah - 1] : [];
  const totalAyahs = surah?.numberOfAyahs ?? 0;
  const ayahText =
    selectedSurah !== null && ayahNumber >= 1 && ayahNumber <= ayahs.length
      ? displayAyahText(selectedSurah, ayahNumber, ayahs[ayahNumber - 1])
      : "";
  const words = ayahText ? ayahText.split(/\s+/).filter(Boolean) : [];
  const ayahComplete = words.length > 0 && revealedCount >= words.length;
  const isLastAyah = ayahNumber >= totalAyahs;
  const hasStar = selectedSurah !== null && stars.includes(selectedSurah);

  const openSurah = (n: number) => {
    setSelectedSurah(n);
    setAyahNumber(1);
    setRevealedCount(0);
    setRevealedAyahs(new Set());
    setJustEarnedStar(false);
  };

  const closeSurah = () => {
    setSelectedSurah(null);
    setAyahNumber(1);
    setRevealedCount(0);
    setRevealedAyahs(new Set());
    setJustEarnedStar(false);
  };

  const goToAyah = (n: number) => {
    if (!surah) return;
    const next = Math.min(Math.max(n, 1), totalAyahs);
    setAyahNumber(next);
    setRevealedCount(0);
    setJustEarnedStar(false);
  };

  // كشف الكلمة التالية؛ عند اكتمال الآية تُسجَّل في آيات السورة المُكملة،
  // وإن اكتملت كل آيات السورة تُمنح النجمة وتُحفظ.
  const revealNextWord = () => {
    if (revealedCount >= words.length || selectedSurah === null) return;
    const nextCount = revealedCount + 1;
    setRevealedCount(nextCount);
    if (nextCount >= words.length) {
      setRevealedAyahs((prev) => {
        const next = new Set(prev);
        next.add(ayahNumber);
        if (next.size >= totalAyahs && !stars.includes(selectedSurah)) {
          const newStars = [...stars, selectedSurah];
          setStars(newStars);
          saveStars(newStars);
          setJustEarnedStar(true);
        }
        return next;
      });
    }
  };

  const revealAll = () => {
    if (words.length === 0 || selectedSurah === null) return;
    setRevealedCount(words.length);
    setRevealedAyahs((prev) => {
      const next = new Set(prev);
      next.add(ayahNumber);
      if (next.size >= totalAyahs && !stars.includes(selectedSurah)) {
        const newStars = [...stars, selectedSurah];
        setStars(newStars);
        saveStars(newStars);
        setJustEarnedStar(true);
      }
      return next;
    });
  };

  const hideWords = () => {
    setRevealedCount(0);
    setJustEarnedStar(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors" title="رجوع">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-lg text-primary flex items-center justify-center gap-1.5">
              <BookOpen className="w-6 h-6" /> وضع الأطفال
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* عودة للوضع العادي + عدّاد النجوم */}
        <div className="flex items-center gap-3 mb-4">
          <Link href="/" className="flex-1">
            <button className="w-full py-3 px-4 rounded-3xl bg-amber-500 text-white font-arabic text-lg flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all">
              <Home className="w-6 h-6" />
              العودة للوضع العادي
            </button>
          </Link>
          <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-3xl px-4 py-3">
            <Star className="w-7 h-7 text-amber-500 fill-amber-500" />
            <span className="font-arabic text-lg font-bold whitespace-nowrap">
              نجومي: {toArabicNum(stars.length)} / {toArabicNum(TOTAL_SURAHS)}
            </span>
          </div>
        </div>

        {selectedSurah === null || !surah ? (
          <div>
            <div className="text-center mb-5">
              <div className="font-arabic text-2xl font-bold">جزء عمّ</div>
              <div className="text-base text-muted-foreground mt-1">
                اختر سورة واقرأها آيةً آية، ثم اكشف كلماتها واحفظها لتفوز بالنجمة
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {KIDS_SURAHS.map((s) => {
                const done = stars.includes(s.number);
                return (
                  <button
                    key={s.number}
                    data-testid={`kids-surah-${s.number}`}
                    onClick={() => openSurah(s.number)}
                    className={`rounded-3xl border p-4 text-right transition-all active:scale-[0.98] ${
                      done
                        ? "bg-amber-50 border-amber-300 dark:bg-amber-950/30 dark:border-amber-700"
                        : "bg-card border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base font-bold flex-shrink-0">
                        {toArabicNum(s.number)}
                      </span>
                      {done && (
                        <Star className="w-7 h-7 text-amber-500 fill-amber-500 flex-shrink-0" />
                      )}
                    </div>
                    <span className="block font-arabic text-xl font-bold mt-2">{s.name}</span>
                    <span className="block text-sm text-muted-foreground mt-0.5">
                      {toArabicNum(s.numberOfAyahs)} {s.numberOfAyahs <= 2 ? "آية" : s.numberOfAyahs <= 10 ? "آيات" : "آية"}
                    </span>
                  </button>
                );
              })}
            </div>

            {stars.length > 0 && (
              <div className="text-center text-base text-muted-foreground mt-5">
                أحسنت! أكملتَ {toArabicNum(stars.length)} {stars.length === 1 ? "سورة" : "سور"} من جزء عمّ — واصل جمع النجوم
              </div>
            )}
            <div className="h-8" />
          </div>
        ) : (
          <div>
            {/* عنوان السورة */}
            <div className="bg-card border border-border rounded-3xl p-4 mb-4 text-center">
              <div className="font-arabic text-2xl font-bold">سورة {surah.name}</div>
              <div className="text-base text-muted-foreground mt-1">
                الآية {toArabicNum(ayahNumber)} من {toArabicNum(totalAyahs)}
                {" · "}
                أكملتَ {toArabicNum(revealedAyahs.size)} من {toArabicNum(totalAyahs)} آيات
              </div>
              <div className="h-2.5 bg-muted rounded-full mt-3 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${totalAyahs > 0 ? (revealedAyahs.size / totalAyahs) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* البسملة */}
            <div className="quran-text text-center leading-loose mb-4" style={{ fontSize: "26px" }} dir="rtl">
              {BASMALA}
            </div>

            {/* بطاقة الآية — اضغط لكشف الكلمة التالية */}
            <button
              data-testid="kids-ayah-card"
              onClick={revealNextWord}
              className="w-full bg-card border border-border rounded-3xl p-6 min-h-[180px] flex flex-col items-center justify-center active:scale-[0.99] transition-all"
            >
              <div className="quran-text text-center leading-loose" style={{ fontSize: "30px" }} dir="rtl">
                {words.map((w, i) =>
                  i < revealedCount ? (
                    <span key={i} className="text-emerald-700 dark:text-emerald-300">
                      {w}{" "}
                    </span>
                  ) : (
                    <span key={i} className="text-muted-foreground/60">
                      •{" "}
                    </span>
                  ),
                )}
                <span className="text-primary inline-block mx-1 text-2xl">﴿{toArabicNum(ayahNumber)}﴾</span>
              </div>
              {!ayahComplete ? (
                <div className="text-base text-muted-foreground mt-4 flex items-center gap-1.5">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  اضغط على الآية لإظهار كلمة
                  <span className="text-sm">
                    ({toArabicNum(revealedCount)} / {toArabicNum(words.length)})
                  </span>
                </div>
              ) : (
                <div className="text-xl font-arabic font-bold text-emerald-600 dark:text-emerald-400 mt-4">
                  أحسنت! أكملت الآية ✓
                </div>
              )}
            </button>

            {/* أزرار اللعبة */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                onClick={revealAll}
                disabled={ayahComplete}
                className="py-3.5 rounded-3xl bg-sky-500 text-white font-arabic text-lg flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <Eye className="w-6 h-6" />
                أظهر الآية كاملة
              </button>
              <button
                onClick={hideWords}
                disabled={revealedCount === 0}
                className="py-3.5 rounded-3xl bg-card border border-border font-arabic text-lg flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <RotateCcw className="w-6 h-6" />
                أخفِ الكلمات وجرّب من جديد
              </button>
            </div>

            {/* التنقل بين الآيات */}
            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                onClick={() => goToAyah(ayahNumber - 1)}
                disabled={ayahNumber <= 1}
                className="py-4 rounded-3xl bg-card border border-border font-arabic text-xl flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                <ChevronRight className="w-7 h-7" />
                السابقة
              </button>
              <button
                data-testid="kids-next-ayah"
                onClick={() => goToAyah(ayahNumber + 1)}
                disabled={!ayahComplete || isLastAyah}
                className="py-4 rounded-3xl bg-emerald-600 text-white font-arabic text-xl flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.98] transition-all"
              >
                التالية
                <ChevronLeft className="w-7 h-7" />
              </button>
            </div>

            {!ayahComplete && (
              <div className="text-center text-sm text-muted-foreground mt-3">
                أكمل كشف كلمات الآية لتفتح زر «التالية»
              </div>
            )}

            {/* الاحتفال بالنجمة */}
            {(justEarnedStar || (hasStar && revealedAyahs.size >= totalAyahs)) && (
              <div className="mt-4 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 p-5 text-center">
                <PartyPopper className="w-10 h-10 mx-auto text-amber-500" />
                <div className="font-arabic text-2xl font-bold mt-2">مبروك! حصلت على نجمة ⭐</div>
                <div className="text-base text-muted-foreground mt-1">
                  أكملتَ سورة {surah.name} كاملة — نجومك الآن {toArabicNum(stars.length)} من {toArabicNum(TOTAL_SURAHS)}
                </div>
              </div>
            )}

            <button
              onClick={closeSurah}
              className="w-full mt-4 py-3.5 rounded-3xl bg-muted font-arabic text-lg active:scale-[0.98] transition-all"
            >
              ← كل سور جزء عمّ
            </button>
            <div className="h-8" />
          </div>
        )}
      </div>
    </div>
  );
}
