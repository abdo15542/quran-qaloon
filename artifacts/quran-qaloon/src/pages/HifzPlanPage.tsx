import { useState, useEffect, useMemo } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, BookOpen, CalendarDays, Check, Bell,
  BellOff, RotateCcw, Target, RefreshCw, ChevronLeft,
} from "lucide-react";
import { QURAN_TEXT, getAyah, displayAyahText } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

interface HifzPlanPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const TOTAL_AYAH = 6236;
const HIFZ_PLAN_KEY = "quran_hifz_plan_v1";

const YEARS_OPTIONS = [
  { years: 1, days: 365 },
  { years: 2, days: 730 },
  { years: 3, days: 1095 },
] as const;

type HifzPlan = {
  years: 1 | 2 | 3;
  startDate: string; // ISO date
  doneCount: number; // number of new ayahs completed
  lastDoneDate: string | null; // YYYY-MM-DD
  reminderOn: boolean;
};

function toArabicNum(n: number | string): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateAr(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
}

function loadPlan(): HifzPlan {
  const fallback: HifzPlan = {
    years: 1,
    startDate: dateKey(new Date()),
    doneCount: 0,
    lastDoneDate: null,
    reminderOn: false,
  };
  try {
    const raw = localStorage.getItem(HIFZ_PLAN_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<HifzPlan>;
    const years = parsed.years === 2 || parsed.years === 3 ? parsed.years : 1;
    const doneCount =
      typeof parsed.doneCount === "number" && parsed.doneCount >= 0
        ? Math.min(Math.floor(parsed.doneCount), TOTAL_AYAH)
        : 0;
    return {
      years,
      startDate: typeof parsed.startDate === "string" && parsed.startDate ? parsed.startDate : fallback.startDate,
      doneCount,
      lastDoneDate: typeof parsed.lastDoneDate === "string" ? parsed.lastDoneDate : null,
      reminderOn: parsed.reminderOn === true,
    };
  } catch {
    return fallback;
  }
}

/** Global ayah order: surahs 1..114, ayahs in order (global index 0..6235).
 *  Built from the bundled Qaloon text as-is — no Basmala added or removed:
 *  surah 1 ayah 1 IS the Basmala, surah 9 has none. */
const GLOBAL_AYAHS: Array<{ surah: number; ayah: number }> = (() => {
  const out: Array<{ surah: number; ayah: number }> = [];
  for (const s of SURAHS) {
    const count = QURAN_TEXT[s.number - 1]?.length ?? s.numberOfAyahs;
    for (let a = 1; a <= count; a++) out.push({ surah: s.number, ayah: a });
  }
  return out;
})();

function ProgressRing({ done, total }: { done: number; total: number }) {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.min(done / total, 1) : 0;
  const offset = circumference * (1 - progress);
  // [1.0.120] One decimal while under 1% — integer rounding reads 0%
  // for the first days (18/6236 = 0.29%), hiding real progress.
  const rawPct = progress * 100;
  const pctText =
    rawPct > 0 && rawPct < 1 ? rawPct.toFixed(1).replace(".", "٫") : String(Math.round(rawPct));
  return (
    <div className="relative flex items-center justify-center">
      <svg width="200" height="200" className="rotate-[-90deg]">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="currentColor" strokeWidth="10" className="text-muted/30" />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div data-testid="hifz-plan-percent" className="font-arabic text-4xl font-bold text-foreground">
          {pctText}٪
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          <bdi dir="ltr" className="tabular-nums">{done} / {total}</bdi> آية
        </div>
      </div>
    </div>
  );
}

export default function HifzPlanPage({ darkMode, toggleDarkMode }: HifzPlanPageProps) {
  const [plan, setPlan] = useState<HifzPlan>(() => loadPlan());

  useEffect(() => {
    try {
      localStorage.setItem(HIFZ_PLAN_KEY, JSON.stringify(plan));
    } catch {
      // storage unavailable
    }
  }, [plan]);

  const days = plan.years * 365;
  const dailyNew = Math.ceil(TOTAL_AYAH / days);
  const today = dateKey(new Date());
  const todayDone = plan.lastDoneDate === today;
  const complete = plan.doneCount >= TOTAL_AYAH;

  const todayAyahs = useMemo(() => {
    if (complete) return [];
    const end = Math.min(plan.doneCount + dailyNew, TOTAL_AYAH);
    return GLOBAL_AYAHS.slice(plan.doneCount, end);
  }, [plan.doneCount, dailyNew, complete]);

  const reviewAyahs = useMemo(() => {
    if (plan.doneCount === 0) return [];
    const start = Math.max(0, plan.doneCount - 20);
    return GLOBAL_AYAHS.slice(start, plan.doneCount);
  }, [plan.doneCount]);

  // Expected finish: start date + the full duration (whole-plan view).
  const expectedFinish = useMemo(() => {
    const d = new Date(`${plan.startDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    d.setDate(d.getDate() + days);
    return dateKey(d);
  }, [plan.startDate, days]);

  const remainingDays = complete ? 0 : Math.ceil((TOTAL_AYAH - plan.doneCount) / dailyNew);

  const markTodayDone = () => {
    if (todayDone || complete) return;
    setPlan((p) => ({
      ...p,
      doneCount: Math.min(p.doneCount + dailyNew, TOTAL_AYAH),
      lastDoneDate: today,
    }));
  };

  const changeYears = (years: 1 | 2 | 3) => {
    if (years === plan.years) return;
    const ok = window.confirm(
      "تغيير مدة الخطة سيعيد ضبط تقدّم الحفظ من البداية. هل أنت متأكد؟",
    );
    if (!ok) return;
    setPlan({
      years,
      startDate: dateKey(new Date()),
      doneCount: 0,
      lastDoneDate: null,
      reminderOn: plan.reminderOn,
    });
  };

  const resetPlan = () => {
    const ok = window.confirm("سيتم إعادة ضبط خطة الحفظ من البداية. هل أنت متأكد؟");
    if (!ok) return;
    setPlan((p) => ({
      ...p,
      startDate: dateKey(new Date()),
      doneCount: 0,
      lastDoneDate: null,
    }));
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
              <BookOpen className="w-5 h-5" /> خطة حفظ القرآن
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {/* Reminder banner — shown when the app is opened, not a native alarm */}
        {plan.reminderOn && !todayDone && !complete && (
          <div
            data-testid="hifz-plan-reminder-banner"
            className="rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 p-4 flex items-center gap-3"
          >
            <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <div className="font-arabic text-base text-amber-800 dark:text-amber-300">
              تذكير: هدف حفظ اليوم لم يُنجز بعد
            </div>
          </div>
        )}

        {complete && (
          <div className="rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 p-4 text-center">
            <div className="font-arabic text-xl text-emerald-700 dark:text-emerald-400">
              ✦ ما شاء الله! أتممتَ حفظ القرآن الكريم كاملاً
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {toArabicNum(TOTAL_AYAH)} آية في {toArabicNum(SURAHS.length)} سورة — تقبّل الله منك
            </div>
          </div>
        )}

        {/* Progress ring */}
        <div className="bg-card border border-border rounded-3xl p-5 flex flex-col items-center gap-3">
          <ProgressRing done={plan.doneCount} total={TOTAL_AYAH} />
          <div className="text-center">
            <div className="font-arabic text-lg">
              حفظتَ {toArabicNum(plan.doneCount)} آية من أصل {toArabicNum(TOTAL_AYAH)}
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              بدأتَ في {formatDateAr(plan.startDate)}
              {expectedFinish ? ` — والمتوقع إتمام الخطة في ${formatDateAr(expectedFinish)}` : ""}
            </div>
            {!complete && (
              <div className="text-sm text-muted-foreground">
                بقي نحو {toArabicNum(remainingDays)} {remainingDays === 1 ? "يوم" : "يوماً"} على هذا المعدّل
              </div>
            )}
          </div>
        </div>

        {/* Duration choice */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">مدة الخطة</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {YEARS_OPTIONS.map((opt) => {
              const perDay = Math.ceil(TOTAL_AYAH / opt.days);
              const active = plan.years === opt.years;
              return (
                <button
                  key={opt.years}
                  data-testid={`hifz-plan-years-${opt.years}`}
                  onClick={() => changeYears(opt.years as 1 | 2 | 3)}
                  className={`py-3 px-2 rounded-2xl font-arabic text-base transition-all active:scale-95 border-2 ${
                    active
                      ? "bg-primary text-primary-foreground border-primary shadow-md"
                      : "bg-muted text-foreground border-border"
                  }`}
                >
                  {toArabicNum(opt.years)} {opt.years === 1 ? "سنة" : "سنوات"}
                  <span className="block text-xs opacity-80 mt-0.5">
                    {toArabicNum(perDay)} {perDay === 1 ? "آية" : "آيات"} في اليوم
                  </span>
                </button>
              );
            })}
          </div>
          <div className="text-sm text-muted-foreground text-center">
            هدفك اليومي:{" "}
            <span data-testid="hifz-plan-daily" className="font-bold text-foreground">
              {toArabicNum(dailyNew)} {dailyNew === 1 ? "آية" : "آيات"} جديدة كل يوم
            </span>
            {" — "}
            تغيير المدة يعيد ضبط الخطة من البداية
          </div>
          {plan.doneCount > 0 && (
            <button
              onClick={resetPlan}
              className="w-full py-2.5 text-sm text-muted-foreground border border-border rounded-xl hover:border-destructive/40 hover:text-destructive transition-colors flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> إعادة ضبط الخطة
            </button>
          )}
        </div>

        {/* Today's target */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">هدف اليوم</span>
            {!complete && (
              <span className="text-xs text-muted-foreground mr-auto">
                من آية {toArabicNum(plan.doneCount + 1)} إلى {toArabicNum(Math.min(plan.doneCount + dailyNew, TOTAL_AYAH))} من {toArabicNum(TOTAL_AYAH)}
              </span>
            )}
          </div>

          {complete ? (
            <div className="text-center text-muted-foreground py-4">
              لا هدف جديد اليوم — الخطة مكتملة، راجع ما حفظتَ وثبّته
            </div>
          ) : (
            <div className="space-y-2">
              {todayAyahs.map((ref) => {
                const surah = SURAHS[ref.surah - 1];
                const ayah = getAyah(ref.surah, ref.ayah);
                const text = ayah ? displayAyahText(ref.surah, ref.ayah, ayah.text) : "";
                return (
                  <Link key={`${ref.surah}:${ref.ayah}`} href={`/surah/${ref.surah}`}>
                    <div className="flex items-start gap-3 p-3 rounded-2xl border border-border hover:border-primary/50 hover:bg-muted/50 transition-colors cursor-pointer">
                      <span className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                        {toArabicNum(ref.ayah)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-arabic text-[15px]">
                          سورة {surah?.name ?? ""} — آية {toArabicNum(ref.ayah)}
                        </span>
                        {text && (
                          <span className="quran-text block text-right leading-loose text-sm text-muted-foreground mt-1" dir="rtl">
                            {text}
                          </span>
                        )}
                      </span>
                      <ChevronLeft className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-1.5" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <button
            data-testid="hifz-plan-done-btn"
            onClick={markTodayDone}
            disabled={todayDone || complete}
            className={`w-full py-3 rounded-2xl font-arabic text-base transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
              todayDone || complete
                ? "bg-muted text-muted-foreground"
                : "bg-emerald-600 text-white hover:opacity-90 shadow-md"
            } disabled:opacity-70`}
          >
            {todayDone ? (
              <>
                <Check className="w-5 h-5" /> تم إنجاز هدف اليوم ✓
              </>
            ) : complete ? (
              "الخطة مكتملة ✓"
            ) : (
              "أنجزت حفظ اليوم"
            )}
          </button>
          {todayDone && !complete && (
            <div className="text-center text-xs text-muted-foreground">
              أحسنت! هدف الغد يبدأ من آية {toArabicNum(plan.doneCount + 1)}
            </div>
          )}
        </div>

        {/* Review: last 20 learned ayahs */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg font-bold">مراجعة ما حفظتَ</span>
            <span className="text-xs text-muted-foreground mr-auto">آخر {toArabicNum(Math.min(20, plan.doneCount))} آية</span>
          </div>
          {reviewAyahs.length === 0 ? (
            <div className="text-center text-muted-foreground py-4 text-sm">
              لم تحفظ أي آية بعد — أنجز هدف اليوم الأول لتبدأ المراجعة هنا
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {reviewAyahs.map((ref) => {
                const surah = SURAHS[ref.surah - 1];
                return (
                  <Link key={`rev-${ref.surah}:${ref.ayah}`} href={`/surah/${ref.surah}`}>
                    <span className="inline-block px-3 py-1.5 rounded-full bg-muted border border-border text-sm font-arabic hover:border-primary/50 hover:bg-primary/10 transition-colors cursor-pointer">
                      {surah?.name ?? ""} {toArabicNum(ref.ayah)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
          <div className="text-xs text-muted-foreground">
            اضغط أي مرجع لفتح السورة ومراجعة الآية فيها
          </div>
        </div>

        {/* Daily reminder */}
        <div className="bg-card border border-border rounded-3xl p-5 space-y-2">
          <button
            data-testid="hifz-plan-reminder-toggle"
            onClick={() => setPlan((p) => ({ ...p, reminderOn: !p.reminderOn }))}
            className="w-full flex items-center justify-between"
          >
            <span className="flex items-center gap-2 font-arabic text-base">
              {plan.reminderOn ? (
                <Bell className="w-5 h-5 text-amber-500" />
              ) : (
                <BellOff className="w-5 h-5 text-muted-foreground" />
              )}
              تذكير يومي بهدف الحفظ
            </span>
            <span
              className={`w-12 h-7 rounded-full p-1 transition-colors flex flex-shrink-0 ${
                plan.reminderOn ? "bg-emerald-500 justify-end" : "bg-muted justify-start"
              }`}
            >
              <span className="w-5 h-5 bg-white rounded-full shadow" />
            </span>
          </button>
          <div className="text-xs text-muted-foreground">
            عند تفعيله يظهر لك تذكير ذهبي أعلى هذه الصفحة عند فتح التطبيق إذا لم تُنجز هدف اليوم بعد. هذا تذكير داخل التطبيق فقط وليس منبّهاً يعمل والتطبيق مغلق.
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground pb-4">
          النص من المصحف المضمّن في التطبيق (رواية قالون عن نافع) — يعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
