// Monthly prayer timetable (جدول مواقيت الشهر) + Friday Kahf reminder
// (تذكير الكهف) — fully offline.
//
// The month table is computed with the EXISTING prayer calculation only:
// getPrayerTimesForCoords(date, lat, lng) from src/data/prayer-times
// (MWL method + the official Libyan Awqaf adjustments) for the active
// location from getActiveLocation() — the same source Home and the
// prayer page use. No prayer math is reimplemented here: one call per
// day of the viewed month (28–31 calls), each returning the five
// prayers for that day.
//
// Friday Kahf reminder: IN-APP ONLY. The native adhan alarm plumbing
// (src/lib/adhan-alarm.ts) can only play adhan audio — every scheduled
// alarm starts a foreground service that plays the full adhan.mp3 /
// Fajr adhan on the ALARM stream — there is no text-only reminder
// function, so reusing it for a Kahf reminder would play the adhan,
// which is wrong. A weekly notification would need new scheduling
// (new id range, new channel, weekly recurrence) outside the existing
// 7-day prayer window, i.e. new native-side work. So the reminder is
// a banner inside the app on Fridays (toggle in localStorage), and the
// UI says so plainly: «التذكير يظهر داخل التطبيق فقط».

import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Moon,
  Sun,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Bell,
  BellOff,
  MapPin,
  Sunrise,
} from "lucide-react";
import {
  PRAYER_NAMES,
  PRAYER_ORDER,
  getPrayerTimesForCoords,
  getActiveLocation,
  formatPrayerTime,
  type DayPrayerTimes,
  type PrayerKey,
} from "@/data/prayer-times";
import { formatHijriDate } from "@/data/hijri";

// Toggle key — absent means ON, like the pre-alert / iqama defaults.
const KAHF_REMINDER_KEY = "quran_kahf_reminder";

function isKahfReminderEnabled(): boolean {
  try {
    return localStorage.getItem(KAHF_REMINDER_KEY) !== "0";
  } catch {
    return true;
  }
}

function setKahfReminderEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(KAHF_REMINDER_KEY, enabled ? "1" : "0");
  } catch {
    // storage unavailable
  }
}

function daysInMonth(year: number, month: number): number {
  // month is 1-based; day 0 of the next month is the last day of this one.
  return new Date(year, month, 0).getDate();
}

function monthNameAr(year: number, month: number): string {
  try {
    return new Intl.DateTimeFormat("ar-LY", { month: "long", year: "numeric" }).format(
      new Date(year, month - 1, 1)
    );
  } catch {
    return `${month}/${year}`;
  }
}

function weekdayNameAr(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-LY", { weekday: "long" }).format(date);
  } catch {
    return "";
  }
}

function fullDateAr(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-LY", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

interface MonthlyPrayerPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function MonthlyPrayerPage({ darkMode, toggleDarkMode }: MonthlyPrayerPageProps) {
  const now = useMemo(() => new Date(), []);
  const [viewed, setViewed] = useState<{ year: number; month: number }>({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
  // Selected day of the viewed month (null = none selected yet).
  const [selectedDay, setSelectedDay] = useState<number | null>(now.getDate());
  const [kahfOn, setKahfOn] = useState<boolean>(isKahfReminderEnabled);

  // The active location — the same source Home and the prayer page use
  // (stored GPS in auto mode, the selected city otherwise). This page
  // does not detect the position itself; Home / the prayer page refresh
  // it, and this page reads the stored result.
  const active = useMemo(() => {
    const loc = getActiveLocation();
    return { lat: loc.lat, lng: loc.lng, label: loc.label };
  }, []);

  const isCurrentMonth =
    viewed.year === now.getFullYear() && viewed.month === now.getMonth() + 1;

  // ---- the whole month, one getPrayerTimesForCoords call per day ----
  const monthDays = useMemo(() => {
    const length = daysInMonth(viewed.year, viewed.month);
    const out: { day: number; date: Date; times: DayPrayerTimes; isFriday: boolean; isToday: boolean }[] = [];
    for (let d = 1; d <= length; d++) {
      const date = new Date(viewed.year, viewed.month - 1, d);
      out.push({
        day: d,
        date,
        times: getPrayerTimesForCoords(date, active.lat, active.lng),
        isFriday: date.getDay() === 5,
        isToday:
          isCurrentMonth && d === now.getDate(),
      });
    }
    return out;
  }, [viewed.year, viewed.month, active.lat, active.lng, isCurrentMonth, now]);

  const isTodayFriday = now.getDay() === 5;

  // Days until the next Friday (0 when today is Friday).
  const daysUntilFriday = (5 - now.getDay() + 7) % 7;

  const selected = useMemo(() => {
    if (selectedDay == null) return null;
    return monthDays.find((d) => d.day === selectedDay) ?? null;
  }, [selectedDay, monthDays]);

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
    setViewed({ year: now.getFullYear(), month: now.getMonth() + 1 });
    setSelectedDay(now.getDate());
  };

  const handleKahfToggle = () => {
    const nextVal = !kahfOn;
    setKahfOn(nextVal);
    setKahfReminderEnabled(nextVal);
  };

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
            <CalendarDays className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg text-primary">جدول مواقيت الشهر</span>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {/* Friday Kahf reminder — in-app banner on Fridays */}
        {kahfOn && isTodayFriday && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 text-center">
            <div className="flex items-center justify-center gap-2 font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-400">
              <BookOpen className="w-5 h-5" />
              اليوم جمعة — لا تنسَ قراءة سورة الكهف
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              «من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»
            </p>
            <Link href="/surah/18">
              <button className="mt-3 px-5 py-2.5 rounded-full bg-emerald-600 text-white font-arabic text-base hover:bg-emerald-700 transition-colors">
                اقرأ سورة الكهف
              </button>
            </Link>
            <p className="text-xs text-muted-foreground mt-3">
              التذكير يظهر داخل التطبيق فقط — افتح التطبيق يوم الجمعة ليذكّرك بها
            </p>
          </div>
        )}

        {/* Not Friday: when the next Friday comes */}
        {kahfOn && !isTodayFriday && (
          <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <span className="font-arabic text-sm text-foreground">
                تذكير الكهف: الجمعة القادمة بعد {daysUntilFriday === 1 ? "يوم واحد" : `${daysUntilFriday} أيام`}
              </span>
            </div>
            <Link href="/surah/18">
              <button className="px-3 py-1.5 rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 text-xs font-arabic hover:bg-emerald-600/20 transition-colors flex-shrink-0">
                سورة الكهف
              </button>
            </Link>
          </div>
        )}

        {/* Kahf reminder toggle */}
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {kahfOn ? (
                <Bell className="w-5 h-5 text-primary" />
              ) : (
                <BellOff className="w-5 h-5 text-muted-foreground" />
              )}
              <div>
                <div className="font-arabic text-base text-foreground">تذكير سورة الكهف يوم الجمعة</div>
                <div className="text-xs text-muted-foreground">
                  يظهر التذكير داخل التطبيق عند فتحه يوم الجمعة — لا يصلك إشعار خارج التطبيق
                </div>
              </div>
            </div>
            <button
              onClick={handleKahfToggle}
              className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${
                kahfOn ? "bg-primary" : "bg-muted-foreground/40"
              }`}
              aria-label="تفعيل تذكير الكهف أو إيقافه"
            >
              <span
                className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${
                  kahfOn ? "right-0.5" : "right-[calc(100%-1.625rem)]"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Month navigation */}
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <button
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
              title="الشهر التالي"
              aria-label="الشهر التالي"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="text-center">
              <div className="font-arabic text-lg font-bold text-foreground">{monthNameAr(viewed.year, viewed.month)}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <MapPin className="w-3 h-3" />
                أوقات {active.label}
              </div>
            </div>
            <button
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-full hover:bg-muted transition-colors"
              title="الشهر السابق"
              aria-label="الشهر السابق"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              onClick={goToday}
              className="w-full mt-2 py-2 rounded-2xl bg-primary text-primary-foreground font-arabic text-sm active:scale-[0.98] transition-all"
            >
              اليوم — العودة إلى الشهر الحالي
            </button>
          )}

          {/* Month table: one row per day, five prayer columns */}
          <div className="mt-3 -mx-1 px-1">
            <table className="w-full border-collapse text-center table-fixed">
              {/* (1.0.134) Day column widened so the «جمعة» badge is never
                  clipped by the Fajr column. */}
              <colgroup><col style={{width:"30%"}} /><col style={{width:"14%"}} /><col style={{width:"14%"}} /><col style={{width:"14%"}} /><col style={{width:"14%"}} /><col style={{width:"14%"}} /></colgroup>
              <thead>
                <tr className="text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 px-0.5 font-arabic font-normal text-right text-[11px]">اليوم</th>
                  {(PRAYER_ORDER as PrayerKey[]).map((key) => (
                    <th key={key} className="py-2 px-0.5 font-arabic font-normal text-[11px]">
                      {PRAYER_NAMES[key]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthDays.map(({ day, date, times, isFriday, isToday }) => {
                  const isSelected = selectedDay === day;
                  return (
                    <tr
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`border-b border-border last:border-b-0 cursor-pointer transition-colors ${
                        isToday
                          ? "bg-primary/15"
                          : isSelected
                            ? "bg-muted"
                            : "hover:bg-muted/50"
                      }`}
                    >
                      <td className="py-2.5 px-0.5 text-right whitespace-nowrap overflow-hidden">
                        <span
                          className={`inline-flex items-center gap-0.5 font-arabic text-sm ${
                            isToday ? "text-primary font-bold" : "text-foreground"
                          }`}
                        >
                          {day}
                          <span className="text-[10px] text-muted-foreground">{weekdayNameAr(date)}</span>
                          {isFriday && (
                            <span className="text-[9px] px-1 py-0.5 rounded-full bg-emerald-600 text-white whitespace-nowrap">
                              جمعة
                            </span>
                          )}
                          {isToday && (
                            <span className="text-[9px] px-1 py-0.5 rounded-full bg-primary text-primary-foreground whitespace-nowrap">
                              اليوم
                            </span>
                          )}
                        </span>
                      </td>
                      {(PRAYER_ORDER as PrayerKey[]).map((key) => (
                        <td
                          key={key}
                          className={`py-2.5 px-0 text-[12.5px] tabular-nums whitespace-nowrap ${
                            isToday ? "text-primary font-bold" : "text-foreground"
                          }`}
                        >
                          {formatPrayerTime(times[key])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-3">
            اضغط على أي يوم لعرض تفاصيل أوقاته — أيام الجمعة مميزة باللون الأخضر
          </p>
        </div>

        {/* Selected day details */}
        {selected && (
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="font-arabic text-lg font-bold text-foreground">{fullDateAr(selected.date)}</div>
            {(() => {
              const hijri = formatHijriDate(selected.date);
              return hijri ? <div className="text-sm text-muted-foreground mt-0.5">{hijri}</div> : null;
            })()}
            {selected.isFriday && (
              <div className="mt-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 flex items-center justify-between gap-3">
                <span className="font-arabic text-sm text-emerald-700 dark:text-emerald-400">
                  يوم جمعة — لا تنسَ قراءة سورة الكهف
                </span>
                <Link href="/surah/18">
                  <button className="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-arabic hover:bg-emerald-700 transition-colors flex-shrink-0">
                    اقرأ الكهف
                  </button>
                </Link>
              </div>
            )}
            <div className="mt-4 space-y-1">
              {(PRAYER_ORDER as PrayerKey[]).map((key) => (
                <div
                  key={key}
                  className="flex items-center justify-between px-1 py-2 border-b border-border last:border-b-0"
                >
                  <span className="font-arabic text-base text-foreground">{PRAYER_NAMES[key]}</span>
                  <span className="text-lg font-bold tabular-nums text-foreground">
                    {formatPrayerTime(selected.times[key])}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between px-1 py-2">
                <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Sunrise className="w-4 h-4" />
                  الشروق
                </span>
                <span className="text-base font-bold tabular-nums text-muted-foreground">
                  {formatPrayerTime(selected.times.sunrise)}
                </span>
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground text-center">
          طريقة الحساب: رابطة العالم الإسلامي مع تعديلات تقويم الأوقاف الليبية الرسمي — نفس أوقات صفحة الصلاة.
        </p>

        <div className="h-8" />
      </div>
    </div>
  );
}
