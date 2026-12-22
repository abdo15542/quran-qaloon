// سجل الختمات (1.0.122): قائمة الختمات الكاملة المُنجَزة مع تاريخ
// كل ختمة (ميلادي + هجري)، وعدّاد إجمالي الختمات، وتقدّم الختمة
// الحالية. كل شيء محلي بالكامل (localStorage)، بلا شبكة وبلا ذكاء
// اصطناعي، ورواية قالون فقط.
//
// التخزين:
//   quran_khatma_history_v1 — ["YYYY-MM-DD", ...] (الأحدث أولاً).
// تقدّم الختمة الحالية يُعاد استعماله من الحالة الموجودة أصلاً:
//   quran_khatma — { completedSurahs: number[], startedAt, lastUpdatedAt }
// (src/hooks/useKhatma.ts)، وهو نفس التقدم الذي يُعلَّم في صفحة
// السورة ويظهر في الرئيسية والإحصائيات. عند تسجيل ختمة والختمة
// الحالية مكتملة (114/114) تبدأ ختمة جديدة تلقائياً؛ وإن لم تكن
// مكتملة يبقى تقدّمها كما هو (قد يكون المستخدم قرأ من المصحف
// الورقي أو من صفحات المصحف دون تعليم السور).

import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, BookOpen, CheckCircle2, Trash2,
  Trophy, CalendarDays, ChevronLeft, PartyPopper,
} from "lucide-react";
import { SURAHS } from "@/data/surahs";
import { formatHijriDate } from "@/data/hijri";
import { useKhatma } from "@/hooks/useKhatma";

interface KhatmaHistoryPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const KHATMA_HISTORY_KEY = "quran_khatma_history_v1";
const TOTAL_SURAHS = 114;

function statNum(n: number): string {
  return n === 0 ? "0" : toArabicNum(n);
}
function toArabicNum(n: number | string): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDateKey(iso: string): Date | null {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateAr(iso: string): string {
  const d = parseDateKey(iso);
  if (!d) return iso;
  return d.toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
}

function formatHijri(iso: string): string {
  const d = parseDateKey(iso);
  if (!d) return "";
  return formatHijriDate(d);
}

function loadHistory(): string[] {
  try {
    const raw = localStorage.getItem(KHATMA_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const dates = parsed.filter(
      (v): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v),
    );
    // الأحدث أولاً، وبلا تكرار.
    return [...new Set(dates)].sort().reverse();
  } catch {
    return [];
  }
}

export default function KhatmaHistoryPage({ darkMode, toggleDarkMode }: KhatmaHistoryPageProps) {
  const [history, setHistory] = useState<string[]>(() => loadHistory());
  const { completedSurahs, totalCompleted, isKhatmaComplete, startedAt, resetKhatma } = useKhatma();
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KHATMA_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // storage unavailable
    }
  }, [history]);

  const today = dateKey(new Date());
  const todayRecorded = history.includes(today);
  const khatmaPct = Math.round((totalCompleted / TOTAL_SURAHS) * 100);

  // أول سورة لم تُقرأ بعد في الختمة الحالية (بالترتيب).
  const nextSurah = useMemo(() => {
    const done = new Set(completedSurahs);
    return SURAHS.find((s) => !done.has(s.number)) ?? null;
  }, [completedSurahs]);

  const startedAtLabel = useMemo(() => {
    const d = new Date(startedAt);
    if (Number.isNaN(d.getTime())) return "";
    return formatDateAr(dateKey(d));
  }, [startedAt]);

  const recordToday = () => {
    if (todayRecorded) return;
    setHistory((prev) => [today, ...prev.filter((d) => d !== today)]);
    if (isKhatmaComplete) {
      // الختمة الحالية مكتملة (114/114): سُجّلت، وتبدأ ختمة جديدة.
      resetKhatma();
      setNotice("تقبّل الله! سُجّلت ختمة اليوم وبدأت ختمة جديدة.");
    } else {
      setNotice("تقبّل الله! سُجّلت ختمة اليوم. تقدّم ختمتك الحالية باقٍ كما هو.");
    }
  };

  const deleteKhatma = (iso: string) => {
    const ok = window.confirm(
      `هل أنت متأكد من حذف ختمة ${formatDateAr(iso)} من السجل؟`,
    );
    if (!ok) return;
    setHistory((prev) => prev.filter((d) => d !== iso));
    setNotice(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1 text-center">
            <div className="font-arabic text-base text-primary flex items-center justify-center gap-1.5">
              <Trophy className="w-5 h-5" /> سجل الختمات
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="تبديل الوضع الليلي">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {/* Total count */}
        <div className="bg-gradient-to-l from-emerald-500/15 to-emerald-500/5 border border-emerald-500/30 rounded-3xl p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-9 h-9 text-emerald-500" />
            <div>
              <div className="font-arabic text-base text-foreground">مجموع الختمات المكتملة</div>
              <div className="text-xs text-muted-foreground">
                {history.length === 0
                  ? "لم تسجّل أي ختمة بعد — أكمل ختمتك الأولى وسجّلها هنا"
                  : history.length === 1
                    ? "ختمة واحدة كاملة — تقبّل الله منك"
                    : `ختمة كاملة — تقبّل الله منك`}
              </div>
            </div>
          </div>
          <div className="text-4xl font-bold text-emerald-500 tabular-nums">{statNum(history.length)}</div>
        </div>

        {notice && (
          <div className="rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 p-4 text-center font-arabic text-base text-emerald-700 dark:text-emerald-400">
            {notice}
          </div>
        )}

        {/* Record today's khatma */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <PartyPopper className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">أكملت ختمة اليوم؟</span>
          </div>
          <div className="text-sm text-muted-foreground text-center">
            اليوم {formatDateAr(today)}
            {formatHijri(today) ? ` — الموافق ${formatHijri(today)}` : ""}
          </div>
          <button
            onClick={recordToday}
            disabled={todayRecorded}
            className={`w-full py-3 rounded-2xl font-arabic text-base transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
              todayRecorded
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                : "bg-emerald-600 text-white hover:opacity-90 shadow-md"
            } disabled:opacity-70`}
          >
            <CheckCircle2 className="w-5 h-5" />
            {todayRecorded ? "سجّلت ختمة اليوم بالفعل ✓" : "أكملت ختمة اليوم"}
          </button>
          <p className="text-xs text-muted-foreground text-center">
            ختمة واحدة في اليوم كحد أقصى. إن كانت ختمتك الحالية مكتملة (١١٤ سورة) تبدأ ختمة جديدة تلقائياً بعد التسجيل.
          </p>
        </div>

        {/* Current khatma progress — reuses the existing quran_khatma state */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">تقدّم الختمة الحالية</span>
            {isKhatmaComplete && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                مكتملة ✓
              </span>
            )}
          </div>
          {isKhatmaComplete ? (
            <div className="text-center font-arabic text-base text-emerald-700 dark:text-emerald-400 py-2">
              🎉 تبارك الله! أتممتَ الختمة الحالية — سجّلها بالزر أعلاه لتبدأ ختمة جديدة
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  قرأتَ {toArabicNum(totalCompleted)} سورة من {toArabicNum(TOTAL_SURAHS)}
                </span>
                <span className="font-bold text-primary tabular-nums">{khatmaPct}٪</span>
              </div>
              <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${khatmaPct}%` }}
                />
              </div>
              <div className="text-sm text-muted-foreground text-center">
                {TOTAL_SURAHS - totalCompleted === 1
                  ? "بقيت سورة واحدة"
                  : TOTAL_SURAHS - totalCompleted === 2
                    ? "بقيت سورتان"
                    : `بقيت ${toArabicNum(TOTAL_SURAHS - totalCompleted)} سورة`}
                {startedAtLabel ? ` — بدأتَ هذه الختمة في ${startedAtLabel}` : ""}
              </div>
              {nextSurah && (
                <Link href={`/surah/${nextSurah.number}`}>
                  <div className="flex items-center justify-between p-3 rounded-2xl border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors cursor-pointer">
                    <span className="font-arabic text-[15px]">
                      السورة التالية: سورة {nextSurah.name} — {toArabicNum(nextSurah.numberOfAyahs)} آية
                    </span>
                    <ChevronLeft className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </Link>
              )}
            </>
          )}
          <p className="text-xs text-muted-foreground text-center">
            تُعلَّم السور المقروءة من صفحة السورة، وهذا التقدّم نفسه يظهر في الرئيسية والإحصائيات.
          </p>
        </div>

        {/* History list */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">الختمات المسجّلة</span>
            {history.length > 0 && (
              <span className="text-xs text-muted-foreground mr-auto">
                {toArabicNum(history.length)} {history.length === 1 ? "ختمة" : "ختمات"}
              </span>
            )}
          </div>
          {history.length === 0 ? (
            <div className="text-center text-muted-foreground py-6 text-sm">
              لا توجد ختمات مسجّلة بعد.
              <br />
              عندما تُكمل قراءة القرآن كاملاً، سجّل ختمتك بالزر أعلاه وستظهر هنا.
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((iso, idx) => (
                <div
                  key={iso}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-border"
                >
                  <span className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {toArabicNum(idx + 1)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-[15px]">
                      {formatDateAr(iso)}
                    </span>
                    {formatHijri(iso) && (
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        الموافق {formatHijri(iso)}
                      </span>
                    )}
                  </span>
                  <button
                    onClick={() => deleteKhatma(iso)}
                    className="p-2 rounded-full text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors"
                    aria-label={`حذف ختمة ${formatDateAr(iso)}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            التاريخ الهجري بحساب أم القرى وقد يختلف يوماً عن إعلان رؤية الهلال.
          </p>
        </div>

        <div className="text-center text-xs text-muted-foreground pb-4">
          سجل الختمات محفوظ على جهازك فقط (رواية قالون عن نافع) — يعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
