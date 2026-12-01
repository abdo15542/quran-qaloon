// Hijri calendar (التقويم الهجري) — monthly Umm al-Qura grid, fully
// offline. All Hijri arithmetic goes through the device's own Intl
// data (islamic-umalqura), the same approach as src/data/hijri.ts —
// no date library, no network calls.

import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Moon, Sun, CalendarDays, ChevronLeft, ChevronRight, Star } from "lucide-react";

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

/** Hijri day/month/year as numbers, via Intl formatToParts (nu-latn gives Latin digits). */
function hijriParts(date: Date): { day: number; month: number; year: number } {
  const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(date);
  let day = 0;
  let month = 0;
  let year = 0;
  for (const p of parts) {
    if (p.type === "day") day = Number(p.value);
    else if (p.type === "month") month = Number(p.value);
    else if (p.type === "year") year = Number(p.value);
  }
  return { day, month, year };
}

function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

/**
 * Gregorian date of Hijri day 1 of (year, month). The average Hijri
 * month is ~29.53 days, so an anchor estimated from today lands
 * within a day or two of the true day 1; scanning ±35 days around
 * it finds the exact day (parts day===1, month/year match). Works
 * for any month the user navigates to, near or far.
 */
function gregorianOfHijriDay1(year: number, month: number): Date | null {
  const today = startOfDay(new Date());
  const cur = hijriParts(today);
  const monthsDiff = (year - cur.year) * 12 + (month - cur.month);
  const anchor = addDays(today, Math.round(monthsDiff * 29.53059));
  for (let d = -35; d <= 35; d++) {
    const cand = addDays(anchor, d);
    const p = hijriParts(cand);
    if (p.day === 1 && p.month === month && p.year === year) return cand;
  }
  return null;
}

/** Length of a Hijri month (29 or 30): scan forward from day 1 until the month changes. */
function hijriMonthLength(year: number, month: number, day1: Date): number {
  for (let d = 1; d <= 30; d++) {
    const p = hijriParts(addDays(day1, d));
    if (p.month !== month || p.year !== year) return d;
  }
  return 30;
}

/** Hijri month name, from Intl on a date inside the month — never typed by hand. */
function hijriMonthName(dateInsideMonth: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { month: "long" }).format(dateInsideMonth);
  } catch {
    return "";
  }
}

function formatGregorianAr(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", year: "numeric" }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

/** Islamic occasions, keyed by (Hijri month, day). */
const OCCASIONS: Record<string, string> = {
  "1-1": "رأس السنة الهجرية",
  "1-10": "عاشوراء",
  "3-12": "المولد النبوي",
  "7-27": "الإسراء والمعراج",
  "8-15": "ليلة النصف من شعبان",
  "9-1": "أول رمضان",
  "9-27": "ليلة القدر (مرجّحة)",
  "10-1": "عيد الفطر",
  "12-9": "يوم عرفة",
  "12-10": "عيد الأضحى",
};

const WEEKDAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

interface HijriCalendarPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function HijriCalendarPage({ darkMode, toggleDarkMode }: HijriCalendarPageProps) {
  const todayParts = useMemo(() => hijriParts(new Date()), []);
  const [viewed, setViewed] = useState<{ year: number; month: number }>({
    year: todayParts.year,
    month: todayParts.month,
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  // ---- month grid, derived from the viewed Hijri (year, month) ----
  const monthInfo = useMemo(() => {
    const day1 = gregorianOfHijriDay1(viewed.year, viewed.month);
    if (!day1) return null;
    const length = hijriMonthLength(viewed.year, viewed.month, day1);
    return {
      day1,
      length,
      firstWeekday: day1.getDay(), // 0 = Sunday
      name: hijriMonthName(day1),
    };
  }, [viewed.year, viewed.month]);

  const isCurrentMonth = viewed.year === todayParts.year && viewed.month === todayParts.month;

  // ---- countdown to the next 1 Ramadan ----
  const ramadan = useMemo(() => {
    const today = startOfDay(new Date());
    for (let d = 0; d <= 400; d++) {
      const cand = addDays(today, d);
      const p = hijriParts(cand);
      if (p.month === 9 && p.day === 1) return { daysLeft: d, date: cand, hijriYear: p.year };
    }
    return null;
  }, []);

  const shiftMonth = (delta: number) => {
    setSelectedDay(null);
    setViewed((v) => {
      let m = v.month + delta;
      let y = v.year;
      while (m < 1) {
        m += 12;
        y -= 1;
      }
      while (m > 12) {
        m -= 12;
        y += 1;
      }
      return { year: y, month: m };
    });
  };

  const goToday = () => {
    setSelectedDay(null);
    setViewed({ year: todayParts.year, month: todayParts.month });
  };

  // Occasions inside the viewed month, in day order.
  const monthOccasions = useMemo(() => {
    if (!monthInfo) return [];
    const out: { day: number; name: string }[] = [];
    for (let d = 1; d <= monthInfo.length; d++) {
      const name = OCCASIONS[`${viewed.month}-${d}`];
      if (name) out.push({ day: d, name });
    }
    return out;
  }, [monthInfo, viewed.month]);

  const selectedGregorian = selectedDay != null && monthInfo ? addDays(monthInfo.day1, selectedDay - 1) : null;

  const cells: (number | null)[] = useMemo(() => {
    if (!monthInfo) return [];
    const out: (number | null)[] = [];
    for (let i = 0; i < monthInfo.firstWeekday; i++) out.push(null);
    for (let d = 1; d <= monthInfo.length; d++) out.push(d);
    return out;
  }, [monthInfo]);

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
              <CalendarDays className="w-5 h-5" /> التقويم الهجري
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* Today, Hijri + Gregorian */}
        <div className="bg-card border border-border rounded-3xl p-4 mb-4 text-center">
          <div className="text-xs text-muted-foreground mb-1">اليوم</div>
          <div className="font-arabic text-xl font-bold">
            {toArabicNum(todayParts.day)} {hijriMonthName(new Date())} {toArabicNum(todayParts.year)} هـ
          </div>
          <div className="text-sm text-muted-foreground mt-1">{formatGregorianAr(new Date())}</div>
        </div>

        {/* Countdown to Ramadan */}
        {ramadan && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-3xl p-4 mb-4 text-center">
            {ramadan.daysLeft === 0 ? (
              <>
                <div className="font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  🌙 اليوم أول رمضان
                </div>
                <div className="text-sm text-muted-foreground mt-1">تقبّل الله منا ومنكم</div>
              </>
            ) : (
              <>
                <div className="font-arabic text-base text-emerald-700 dark:text-emerald-400">
                  المتبقي على أول رمضان {toArabicNum(ramadan.hijriYear)} هـ
                </div>
                <div className="font-arabic text-3xl font-bold mt-1">
                  {toArabicNum(ramadan.daysLeft)} {ramadan.daysLeft === 1 ? "يوم" : ramadan.daysLeft === 2 ? "يومان" : "يوماً"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  أول رمضان يوافق {formatGregorianAr(ramadan.date)}
                </div>
              </>
            )}
          </div>
        )}

        {/* Month navigation */}
        <div className="bg-card border border-border rounded-3xl p-4 mb-4">
          <div className="flex items-center justify-between gap-2 mb-4">
            <button
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
              title="الشهر التالي"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="text-center">
              <div className="font-arabic text-lg font-bold">
                {monthInfo ? monthInfo.name : ""} {toArabicNum(viewed.year)} هـ
              </div>
              {monthInfo && (
                <div className="text-xs text-muted-foreground">
                  {formatGregorianAr(monthInfo.day1)} — {formatGregorianAr(addDays(monthInfo.day1, monthInfo.length - 1))}
                </div>
              )}
            </div>
            <button
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
              title="الشهر السابق"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              onClick={goToday}
              className="w-full mb-4 py-2 rounded-2xl bg-primary text-primary-foreground font-arabic text-sm active:scale-[0.98] transition-all"
            >
              اليوم — العودة إلى الشهر الحالي
            </button>
          )}

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((w, i) => (
              <div
                key={w}
                className={`text-center text-xs py-1 font-arabic ${i === 5 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-muted-foreground"}`}
              >
                {w}
              </div>
            ))}
          </div>

          {/* Day grid */}
          {monthInfo ? (
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                if (d === null) return <div key={`blank-${i}`} />;
                const isToday = isCurrentMonth && d === todayParts.day;
                const isSelected = selectedDay === d;
                const occasion = OCCASIONS[`${viewed.month}-${d}`];
                return (
                  <button
                    key={d}
                    onClick={() => setSelectedDay(d)}
                    className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all active:scale-90 ${
                      isToday
                        ? "bg-primary text-primary-foreground shadow-md"
                        : isSelected
                          ? "bg-muted ring-2 ring-primary"
                          : "hover:bg-muted"
                    }`}
                  >
                    <span className="font-arabic text-base leading-none">{toArabicNum(d)}</span>
                    {occasion && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          isToday ? "bg-primary-foreground" : "bg-amber-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">تعذّر حساب هذا الشهر</div>
          )}

          {/* Occasions in this month */}
          {monthOccasions.length > 0 && (
            <div className="mt-4 pt-3 border-t border-border space-y-2">
              {monthOccasions.map((o) => (
                <div key={o.day} className="flex items-center gap-2 text-sm">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 flex-shrink-0" />
                  <span className="font-arabic">
                    {toArabicNum(o.day)} {monthInfo?.name}: {o.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected day details */}
        {selectedDay != null && selectedGregorian && monthInfo && (
          <div className="bg-card border border-border rounded-3xl p-4">
            <div className="font-arabic text-base font-bold mb-1">
              {toArabicNum(selectedDay)} {monthInfo.name} {toArabicNum(viewed.year)} هـ
            </div>
            <div className="text-sm text-muted-foreground">
              يوافق {formatGregorianAr(selectedGregorian)}
            </div>
            {OCCASIONS[`${viewed.month}-${selectedDay}`] && (
              <div className="text-sm text-amber-600 dark:text-amber-400 font-arabic mt-2 flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {OCCASIONS[`${viewed.month}-${selectedDay}`]}
              </div>
            )}
            {isCurrentMonth && selectedDay === todayParts.day && (
              <div className="text-sm text-primary font-arabic mt-2">هذا هو اليوم</div>
            )}
          </div>
        )}

        <div className="text-center text-xs text-muted-foreground mt-4">
          التقويم الهجري حسابي (أم القرى) وقد يختلف يوماً عن إعلان رؤية الهلال
        </div>

        <div className="h-8" />
      </div>
    </div>
  );
}
