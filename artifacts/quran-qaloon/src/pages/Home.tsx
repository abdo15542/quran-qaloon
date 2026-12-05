import { useState, useMemo, useEffect } from "react";
import { Search, BookOpen, Moon, Sun, Info, SearchIcon, RotateCcw, CheckCircle2, Heart, Clock, BarChart3, Compass, Sparkles, Quote, Brain, ChartLine, Copy, Share2, Eye, Languages, ScrollText, Hash, HandHeart, CalendarCheck, Trophy, ShieldCheck, GraduationCap, CalendarDays, Baby, Users, PenLine, Mic, ListMusic, Target, History, Pause } from "lucide-react";
import { SURAHS, RECITERS, buildAudioUrl } from "@/data/surahs";
import { getAyah, displayAyahText } from "@/data/quran-text";
import { getVerseOfDay } from "@/data/verse-of-day";
import { formatHijriDate } from "@/data/hijri";
import { getQibla } from "@/data/qibla";
import { useListeningProgress } from "@/hooks/useListeningProgress";
import { useKhatma } from "@/hooks/useKhatma";
import { useFavourites } from "@/hooks/useFavourites";
import { useWird } from "@/hooks/useWird";
import { getNextPrayerForCoords, getActiveLocation, formatPrayerTime, formatCountdown, PRAYER_NAMES, ensurePrayerRemindersScheduled, refreshLocationIfStale, isPrayerReminderEnabled, isExactAlarmGranted, openExactAlarmSettingsPage } from "@/data/prayer-times";
import { refreshAfterPrayerAthkar } from "@/hooks/useAthkarReminders";
import { updateWidgetData } from "@/lib/widget-data";
import { Capacitor } from "@capacitor/core";
import { getLastJamahiriyaPage } from "@/data/jamahiriya";
import DownloadButton from "@/components/DownloadButton";
import AnnouncementBar from "@/components/AnnouncementBar";
import { Link } from "wouter";

interface HomeProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat("ar-SA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(ts));
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function getSelectedReciter() {
  const reciterId = localStorage.getItem("quran_reciter") ?? "hudhaify-qaloon";
  return (
    RECITERS.find((r) => r.id === reciterId) ??
    RECITERS.find((r) => r.id === "hudhaify-qaloon") ??
    RECITERS[0]
  );
}

export default function Home({ darkMode, toggleDarkMode }: HomeProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "meccan" | "medinan" | "disputed">("all");
  const [showLegend, setShowLegend] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const { getAllProgress } = useListeningProgress();
  const allProgress = getAllProgress();
  const inProgressSurahs = Object.values(allProgress);

  const {
    totalCompleted,
    isKhatmaComplete,
    startedAt,
    isCompleted,
    resetKhatma,
  } = useKhatma();

  const { count: favouritesCount } = useFavourites();

  const { startPage, endPage, streak, todayDone } = useWird();

  // Next prayer for the Home card (live countdown, 30s tick) + keep the
  // prayer-reminder window fresh whenever the app opens. The location is
  // the active one: stored GPS coordinates in auto mode, the selected
  // city otherwise. Opening the app refreshes the position by itself
  // (refreshLocationIfStale — auto mode only, and only when the stored
  // position is older than 15 minutes), so travelling to another city
  // changes the times without any tap; the card re-renders on its 1s
  // tick once the new position lands.
  const [now, setNow] = useState(() => new Date());
  const activeLoc = getActiveLocation();
  const nextPrayer = useMemo(
    () => getNextPrayerForCoords(now, activeLoc.lat, activeLoc.lng),
    [now, activeLoc.lat, activeLoc.lng]
  );
  // True when the reminder is on but the exact-alarm permission is
  // denied, so the adhan falls back to the notification sound: the
  // prayer card shows a one-line status for it (native only — the web
  // preview has no exact alarms at all).
  const [exactAlarmDenied, setExactAlarmDenied] = useState(false);
  useEffect(() => {
    // Tick every second: the countdown shows seconds in the last
    // minute, and a 30s tick left the seconds frozen for up to half
    // a minute before jumping.
    const t = window.setInterval(() => setNow(new Date()), 1000);
    // Automatic position refresh on app open (1.0.88): travelling to
    // another city updates the times by itself — no tap on any GPS
    // button. Runs before the reminder refresh, so the alarms follow
    // the new position too. Silent on failure (keeps stored position).
    refreshLocationIfStale().catch(() => {});
    ensurePrayerRemindersScheduled().catch(() => {});
    // تذكيرات أذكار بعد الصلاة (اليوم وغدًا) + بيانات ويدجت الشاشة الرئيسية.
    refreshAfterPrayerAthkar().catch(() => {});
    updateWidgetData().catch(() => {});
    if (Capacitor.isNativePlatform() && isPrayerReminderEnabled()) {
      isExactAlarmGranted().then((ok) => setExactAlarmDenied(!ok)).catch(() => {});
    }
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastMushafPage = getLastJamahiriyaPage();

  // آية اليوم — ثابتة لكل يوم (بذرة من التاريخ)، اضغط للانتقال إليها.
  const verseOfDay = useMemo(() => getVerseOfDay(new Date()), []);
  const verseAyah = getAyah(verseOfDay.surah, verseOfDay.ayah);
  const verseSurah = SURAHS.find((s) => s.number === verseOfDay.surah);

  const reciter = getSelectedReciter();

  const filtered = useMemo(() => {
    const searchDigits = search.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
    return SURAHS.filter((s) => {
      const matchesSearch =
        search === "" ||
        s.name.includes(search) ||
        s.englishName.toLowerCase().includes(search.toLowerCase()) ||
        String(s.number).includes(searchDigits);
      const matchesFilter =
        filter === "all" ||
        (filter === "meccan" && s.revelationType === "Meccan") ||
        (filter === "medinan" && s.revelationType === "Medinan") ||
        (filter === "disputed" && s.revelationType === "Disputed");
      return matchesSearch && matchesFilter;
    });
  }, [search, filter]);

  const meccanCount = SURAHS.filter((s) => s.revelationType === "Meccan").length;
  const medinanCount = SURAHS.filter((s) => s.revelationType === "Medinan").length;
  const disputedCount = SURAHS.filter((s) => s.revelationType === "Disputed").length;

  const khatmaPct = Math.round((totalCompleted / 114) * 100);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <div className="font-bold text-lg text-foreground leading-tight">ترتيل ليبيا</div>
              <div className="text-[11px] text-muted-foreground leading-tight">القرآن الكريم</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/search">
              <button className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:scale-95" title="البحث في القرآن">
                <SearchIcon className="w-5 h-5" />
              </button>
            </Link>
            <button onClick={toggleDarkMode} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:scale-95" title={darkMode ? "الوضع النهاري" : "الوضع الليلي"}>
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <AnnouncementBar />

        {/* البطل: البسملة + التاريخ الهجري + الصلاة القادمة */}
        <div className="hero-gradient rounded-[2rem] p-6 pt-7 mb-6 shadow-xl relative overflow-hidden animate-fade-up">
          <div className="hero-pattern absolute inset-0 pointer-events-none" />
          <div className="relative">
            <div className="bismillah-text text-[2rem] sm:text-4xl text-center mb-1.5 leading-relaxed" style={{ color: "#F2CE6B", textShadow: "0 2px 12px rgba(0,0,0,0.25)" }}>
              بسم الله الرحمن الرحيم
            </div>
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="w-8 h-px bg-[#F2CE6B]/50" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#F2CE6B]" />
              <span className="w-8 h-px bg-[#F2CE6B]/50" />
            </div>
            <div className="flex justify-center mb-5">
              <span className="hero-muted text-xs bg-white/10 backdrop-blur px-3 py-1.5 rounded-full">
                {formatHijriDate(now)} — {activeLoc.label}
              </span>
            </div>
            <Link href="/prayer-times">
              <div className="bg-white/10 backdrop-blur rounded-2xl px-4 py-3.5 flex items-center justify-between cursor-pointer hover:bg-white/15 active:scale-[0.99] transition-all">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" style={{ color: "#F2CE6B" }} />
                  </span>
                  <div>
                    <div className="text-[15px] font-bold">الصلاة القادمة: {PRAYER_NAMES[nextPrayer.key]}</div>
                    <div className="hero-muted text-xs mt-0.5">اضغط لعرض أوقات الصلاة والأذان</div>
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="text-[1.7rem] leading-none font-bold tabular-nums">{formatPrayerTime(nextPrayer.time)}</div>
                  <div className="text-[11px] font-bold mt-1.5 px-2 py-0.5 rounded-full bg-[#F2CE6B] text-emerald-950 inline-block">
                    متبقٍّ {formatCountdown(nextPrayer.time.getTime() - now.getTime())}
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* [1.0.94] المتابعة اليومية في الأعلى — بطاقتان كاملتان مكدّستان فوق،
            بنفس تصميمهما الأصلي (الشارات والسلسلة كما كانت)؛ نُقلا من أسفل
            الشبكة، لا نسخة مكررة. (1.0.93 وضعتهما في صف ضيّق من عمودين —
            المستخدم: «أريدهما فوق على شكل بطاقات».) */}
        <Link href="/wird">
          <div className="bg-gradient-to-l from-amber-500/15 to-amber-500/5 border border-amber-500/30 rounded-3xl p-4 mb-3 hover:border-amber-500/60 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer animate-fade-up" style={{ animationDelay: "60ms" }}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-lg">📖</span>
              <span className="font-arabic text-base text-foreground">وردي اليومي</span>
              {todayDone ? (
                <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 px-2 py-0.5 rounded-full">✓ أُكمل اليوم</span>
              ) : (
                <span className="text-xs text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 rounded-full">
                  {startPage === endPage ? `صفحة ${startPage}` : `الصفحات ${startPage} – ${endPage}`}
                </span>
              )}
              {streak > 0 && (
                <span className="text-xs text-muted-foreground">🔥 {streak} {streak === 1 ? "يوم" : streak === 2 ? "يومين" : "أيام"}</span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">
              {todayDone
                ? "أحسنت! ورد الغد بانتظارك"
                : "وردك اليومي بانتظارك — اضغط لتبدأ القراءة"}
            </div>
          </div>
        </Link>

        {/* المصحف — مصحف الجماهيرية بملء الشاشة للقراءة السريعة */}
        <Link href={`/reading/${lastMushafPage}`}>
          <div className="bg-gradient-to-l from-primary/15 to-primary/5 border border-primary/30 rounded-3xl p-4 mb-6 hover:border-primary/60 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer animate-fade-up" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5" /></span>
              <span className="font-arabic text-base text-foreground">المصحف</span>
              <span className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">مصحف الجماهيرية • ٦٠٢ صفحة</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {lastMushafPage > 1
                ? `متابعة القراءة — صفحة ${lastMushafPage}`
                : "وضع القراءة بملء الشاشة — اسحب للتنقل بين الصفحات"}
            </div>
          </div>
        </Link>

        {/* Khatma Progress Card — حلقة تقدم */}
        <div className={`mb-6 card-modern overflow-hidden animate-fade-up ${
          isKhatmaComplete
            ? "border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/20"
            : "border-border bg-card"
        }`} style={{ animationDelay: "120ms" }}>
          <div className="px-5 py-4 flex items-center gap-4">
            <div className="relative w-[76px] h-[76px] shrink-0">
              <svg viewBox="0 0 76 76" className="w-full h-full -rotate-90">
                <circle cx="38" cy="38" r="30" fill="none" strokeWidth="7" className="stroke-muted" />
                <circle
                  cx="38" cy="38" r="30" fill="none" strokeWidth="7" strokeLinecap="round"
                  strokeDasharray={188.5}
                  strokeDashoffset={188.5 * (1 - khatmaPct / 100)}
                  className={isKhatmaComplete ? "stroke-emerald-500" : "stroke-primary"}
                  style={{ transition: "stroke-dashoffset 0.6s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-lg font-bold leading-none ${isKhatmaComplete ? "text-emerald-600 dark:text-emerald-400" : "text-primary"}`}>{khatmaPct}٪</span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg">{isKhatmaComplete ? "🎉" : "📿"}</span>
                <div className="font-arabic text-[15px] font-bold text-foreground">
                  {isKhatmaComplete ? "تبارك الله! أتممت الختمة" : "ختمة القرآن الكريم"}
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                بدأت بتاريخ {formatDate(startedAt)} · {totalCompleted}/114 سورة مكتملة
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {114 - totalCompleted > 0 ? `${114 - totalCompleted} سورة متبقية` : "الختمة مكتملة"}
              </div>
            </div>
            {totalCompleted > 0 && (
              <button
                onClick={() => setShowResetConfirm(true)}
                className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground shrink-0 active:scale-95"
                title="بدء ختمة جديدة"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {showResetConfirm && (
            <div className="border-t border-border bg-muted/50 px-5 py-3 flex items-center justify-between gap-3">
              <span className="text-sm font-arabic text-foreground">هل تريد بدء ختمة جديدة؟ سيتم مسح تقدمك الحالي.</span>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => { resetKhatma(); setShowResetConfirm(false); }}
                  className="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-xs hover:opacity-90 transition-opacity"
                >
                  نعم، ابدأ من جديد
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs hover:bg-muted transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </div>

        {/* آية اليوم */}
        {verseAyah && verseSurah && (
          <Link href={`/surah/${verseOfDay.surah}?ayah=${verseOfDay.ayah}`}>
            <div className="card-modern p-5 pt-4 mb-6 cursor-pointer hover:shadow-lg active:scale-[0.99] transition-all border-r-4 border-r-amber-500 animate-fade-up" style={{ animationDelay: "180ms" }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Quote className="w-4 h-4" />
                </span>
                <span className="font-bold text-[15px] text-foreground">آية اليوم</span>
                <span className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full">
                  سورة {verseSurah.name} — الآية {toArabicNum(verseOfDay.ayah)}
                </span>
              </div>
              <div className="quran-text text-foreground text-center" dir="rtl" style={{ fontSize: "1.65rem" }}>
                {displayAyahText(verseOfDay.surah, verseOfDay.ayah, verseAyah.text)} ﴿{toArabicNum(verseOfDay.ayah)}﴾
              </div>
              <div className="text-center text-xs text-muted-foreground mt-1">اضغط للاستماع إلى الآية</div>
            </div>
          </Link>
        )}

        {/* الوصول السريع */}
        <div className="flex items-center gap-2 mb-3 animate-fade-up" style={{ animationDelay: "240ms" }}>
          <span className="section-label text-sm">الوصول السريع</span>
          <span className="flex-1 h-px bg-border" />
        </div>
        <div className="grid grid-cols-2 gap-3 mb-6 animate-fade-up" style={{ animationDelay: "240ms" }}>
          <Link href="/favourites">
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.08] dark:bg-rose-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-rose-500 flex items-center justify-center shrink-0 shadow-sm"><Heart className="w-5 h-5 fill-rose-500" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">المفضلة</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {favouritesCount > 0
                  ? `${favouritesCount} آية محفوظة`
                  : "احفظ آياتك المفضلة هنا"}
              </div>
            </div>
          </Link>
          <Link href="/juz">
            <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.08] dark:bg-emerald-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-primary flex items-center justify-center shrink-0 shadow-sm"><BookOpen className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">الأجزاء</span>
              </div>
              <div className="text-xs text-muted-foreground">تصفح المصحف بالجزء — ٣٠ جزءًا</div>
            </div>
          </Link>
          <Link href="/hizb">
            <div className="rounded-3xl border border-violet-500/25 bg-violet-500/[0.08] dark:bg-violet-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-sm"><BookOpen className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">الأحزاب</span>
              </div>
              <div className="text-xs text-muted-foreground">تصفح المصحف بالحزب — ٦٠ حزبًا وآيات السجدة</div>
            </div>
          </Link>
          <Link href="/prayer-times">
            <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.08] dark:bg-amber-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm"><Clock className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">أوقات الصلاة</span>
              </div>
              <div className="text-xs text-muted-foreground">أوقات الصلوات الخمس والأذان الكامل · {activeLoc.label}</div>
              {exactAlarmDenied && (
                <div
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openExactAlarmSettingsPage();
                  }}
                  className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 cursor-pointer"
                >
                  الأذان الكامل غير مفعّل — اضغط لفتحه
                </div>
              )}
            </div>
          </Link>
          <Link href="/stats">
            <div className="rounded-3xl border border-sky-500/25 bg-sky-500/[0.08] dark:bg-sky-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm"><BarChart3 className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">إحصائياتي</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {totalCompleted}/١١٤ سورة مكتملة — وسلسلة الورد {streak} {streak === 1 ? "يوم" : streak === 2 ? "يومين" : "أيام"}
              </div>
            </div>
          </Link>
          <Link href="/qibla">
            <div className="rounded-3xl border border-teal-500/25 bg-teal-500/[0.08] dark:bg-teal-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-sm"><Compass className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">اتجاه القبلة</span>
              </div>
              <div className="text-xs text-muted-foreground">
                القبلة {getQibla(activeLoc.lat, activeLoc.lng).bearing.toFixed(1)}° من الشمال — {getQibla(activeLoc.lat, activeLoc.lng).distanceKm.toLocaleString("ar-EG")} كم من مكة
              </div>
            </div>
          </Link>
          <Link href="/asma">
            <div className="rounded-3xl border border-indigo-500/25 bg-indigo-500/[0.08] dark:bg-indigo-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-sm"><Sparkles className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">أسماء الله الحسنى</span>
              </div>
              <div className="text-xs text-muted-foreground">الأسماء التسعة والتسعون ومعانيها</div>
            </div>
          </Link>
          {/* [1.0.74] المميزات العميقة دون إنترنت */}
          <Link href="/hifz">
            <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.08] dark:bg-emerald-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm"><Brain className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">الحفظ الذكي</span>
              </div>
              <div className="text-xs text-muted-foreground">مراجعة اليوم بتكرار متباعد — قيّم حفظك بعد القراءة</div>
            </div>
          </Link>
          <Link href="/analytics">
            <div className="rounded-3xl border border-sky-500/25 bg-sky-500/[0.08] dark:bg-sky-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm"><ChartLine className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">تحليلات القراءة</span>
              </div>
              <div className="text-xs text-muted-foreground">الوتيرة والسلاسل وأضعف السور وتوقع إتمام الختمة</div>
            </div>
          </Link>
          {/* [1.0.114] المميزات الأعمق — ست بطاقات جديدة؛ الشبكة الآن 16 بطاقة (8 صفوف × عمودين) */}
          <Link href="/mutashabihat">
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.08] dark:bg-rose-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-sm"><Copy className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">المتشابهات</span>
              </div>
              <div className="text-xs text-muted-foreground">آيات متشابهة جنبًا إلى جنب والكلمة المختلفة مظللة + اختبار «من أي سورة؟»</div>
            </div>
          </Link>
          <Link href="/topic-map">
            <div className="rounded-3xl border border-violet-500/25 bg-violet-500/[0.08] dark:bg-violet-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-sm"><Share2 className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">خريطة مواضيع القرآن</span>
              </div>
              <div className="text-xs text-muted-foreground">تصفح مواضيع القرآن وآيات كل موضوع والمواضيع القريبة منها</div>
            </div>
          </Link>
          <Link href="/hifz-trainer">
            <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.08] dark:bg-amber-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm"><Eye className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">مدرّب الحفظ</span>
              </div>
              <div className="text-xs text-muted-foreground">تلميح الكلمة الأولى وإعادة ترتيب الكلمات — باللمس فقط، بلا مايك</div>
            </div>
          </Link>
          <Link href="/compare-tafsir">
            <div className="rounded-3xl border border-cyan-500/25 bg-cyan-500/[0.08] dark:bg-cyan-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 shadow-sm"><Languages className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">التفسير المقارن</span>
              </div>
              <div className="text-xs text-muted-foreground">تفسير الميسر والجلالين جنبًا إلى جنب لنفس الآية</div>
            </div>
          </Link>
          <Link href="/prophets">
            <div className="rounded-3xl border border-orange-500/25 bg-orange-500/[0.08] dark:bg-orange-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 shadow-sm"><ScrollText className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">قصص الأنبياء</span>
              </div>
              <div className="text-xs text-muted-foreground">قصة كل نبي من الآيات التي ذكرته، مرتبة بترتيب المصحف</div>
            </div>
          </Link>
          {/* [1.0.118] قسم الأدعية */}
          <Link href="/duas">
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.08] dark:bg-rose-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-sm"><HandHeart className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">الأدعية</span>
              </div>
              <div className="text-xs text-muted-foreground">أدعية نصية كاملة + تسجيلات حصن المسلم — ٢٩٠ دعاءً و١٣١ تسجيلاً</div>
            </div>
          </Link>
          <Link href="/deep-stats">
            <div className="rounded-3xl border border-fuchsia-500/25 bg-fuchsia-500/[0.08] dark:bg-fuchsia-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0 shadow-sm"><Hash className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">إحصائيات القرآن العميقة</span>
              </div>
              <div className="text-xs text-muted-foreground">أكثر الكلمات تكرارًا والكلمات النادرة وإحصاء كل سورة</div>
            </div>
          </Link>
          {/* [1.0.120] المميزات الست الجديدة */}
          <Link href="/hifz-plan">
            <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.08] dark:bg-emerald-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm"><CalendarCheck className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">خطة حفظ القرآن</span>
              </div>
              <div className="text-xs text-muted-foreground">احفظ القرآن كاملًا بخطة سنة أو سنتين أو ثلاث — هدف يومي ومراجعة</div>
            </div>
          </Link>
          <Link href="/hifz-challenge">
            <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.08] dark:bg-amber-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm"><Trophy className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">تحدي الحفظ</span>
              </div>
              <div className="text-xs text-muted-foreground">أكمل الآية ورتّب الآيات واختر الآية التالية — مستويات ونقاط</div>
            </div>
          </Link>
          <Link href="/ruqyah">
            <div className="rounded-3xl border border-teal-500/25 bg-teal-500/[0.08] dark:bg-teal-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-sm"><ShieldCheck className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">الرقية الشرعية</span>
              </div>
              <div className="text-xs text-muted-foreground">آيات الرقية وأدعيتها — قراءة واستماع للسور كاملة</div>
            </div>
          </Link>
          <Link href="/tajweed-lessons">
            <div className="rounded-3xl border border-sky-500/25 bg-sky-500/[0.08] dark:bg-sky-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm"><GraduationCap className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">دروس التجويد</span>
              </div>
              <div className="text-xs text-muted-foreground">١٨ درسًا خطوة بخطوة بأمثلة حقيقية من الآيات</div>
            </div>
          </Link>
          <Link href="/hijri-calendar">
            <div className="rounded-3xl border border-violet-500/25 bg-violet-500/[0.08] dark:bg-violet-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-sm"><CalendarDays className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">التقويم الهجري</span>
              </div>
              <div className="text-xs text-muted-foreground">تقويم شهري هجري والمناسبات الإسلامية والعد التنازلي لرمضان</div>
            </div>
          </Link>
          <Link href="/kids">
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.08] dark:bg-rose-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-sm"><Baby className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">وضع الأطفال</span>
              </div>
              <div className="text-xs text-muted-foreground">سور جزء عمّ بنص كبير ولعبة حفظ باللمس ونجوم</div>
            </div>
          </Link>
          {/* [1.0.121] المميزات الست الجديدة */}
          <Link href="/reciter-compare">
            <div className="rounded-3xl border border-indigo-500/25 bg-indigo-500/[0.08] dark:bg-indigo-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 shadow-sm"><Users className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">اسمع الآية بسبعة قرّاء</span>
              </div>
              <div className="text-xs text-muted-foreground">نفس الآية بصوت كل القراء السبعة — ضغطة لكل قارئ</div>
            </div>
          </Link>
          <Link href="/writing-test">
            <div className="rounded-3xl border border-orange-500/25 bg-orange-500/[0.08] dark:bg-orange-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 shadow-sm"><PenLine className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">اختبار الكتابة من الحفظ</span>
              </div>
              <div className="text-xs text-muted-foreground">اكتب الآية من حفظك والتصحيح كلمة بكلمة</div>
            </div>
          </Link>
          <Link href="/fadael">
            <div className="rounded-3xl border border-yellow-500/25 bg-yellow-500/[0.08] dark:bg-yellow-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-yellow-600 dark:text-yellow-400 flex items-center justify-center shrink-0 shadow-sm"><Sparkles className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">فضائل السور</span>
              </div>
              <div className="text-xs text-muted-foreground">فضل كل سورة ثبت بالأحاديث الصحيحة مع ذكر المصدر</div>
            </div>
          </Link>
          <Link href="/makharij">
            <div className="rounded-3xl border border-cyan-500/25 bg-cyan-500/[0.08] dark:bg-cyan-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 shadow-sm"><Mic className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">مخارج الحروف</span>
              </div>
              <div className="text-xs text-muted-foreground">دليل تفاعلي لمخارج الحروف السبعة عشر بأمثلة من الآيات</div>
            </div>
          </Link>
          <Link href="/monthly-prayer">
            <div className="rounded-3xl border border-slate-500/25 bg-slate-500/[0.08] dark:bg-slate-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0 shadow-sm"><Clock className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">جدول مواقيت الشهر</span>
              </div>
              <div className="text-xs text-muted-foreground">مواقيت الشهر كاملاً وتذكير بقراءة الكهف يوم الجمعة</div>
            </div>
          </Link>
          {/* [1.0.122] المميزات الست الجديدة */}
          <Link href="/tafsir-search">
            <div className="rounded-3xl border border-teal-500/25 bg-teal-500/[0.08] dark:bg-teal-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 shadow-sm"><Search className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">بحث داخل التفسير</span>
              </div>
              <div className="text-xs text-muted-foreground">ابحث في التيسير والجلالين والنتيجة توصلك للآية</div>
            </div>
          </Link>
          <Link href="/playlists">
            <div className="rounded-3xl border border-rose-500/25 bg-rose-500/[0.08] dark:bg-rose-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-sm"><ListMusic className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">قوائم التشغيل الصوتية</span>
              </div>
              <div className="text-xs text-muted-foreground">جزء عمّ وسور الصباح وقبل النوم وقائمتك الخاصة</div>
            </div>
          </Link>
          <Link href="/tajweed-drills">
            <div className="rounded-3xl border border-violet-500/25 bg-violet-500/[0.08] dark:bg-violet-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 shadow-sm"><Target className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">تدريب أحكام التجويد</span>
              </div>
              <div className="text-xs text-muted-foreground">حدّد الحكم في الآية من آيات حقيقية مع نقاط ومستويات</div>
            </div>
          </Link>
          <Link href="/revelation-order">
            <div className="rounded-3xl border border-amber-500/25 bg-amber-500/[0.08] dark:bg-amber-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-sm"><Hash className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">ترتيب النزول</span>
              </div>
              <div className="text-xs text-muted-foreground">السور بترتيب نزولها مكية ومدنية مع سياق كل سورة</div>
            </div>
          </Link>
          <Link href="/khatma-history">
            <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.08] dark:bg-emerald-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm"><History className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">سجل الختمات</span>
              </div>
              <div className="text-xs text-muted-foreground">ختماتك الكاملة بتاريخها وتقدم الختمة الحالية</div>
            </div>
          </Link>
          <Link href="/waqf-guide">
            <div className="rounded-3xl border border-sky-500/25 bg-sky-500/[0.08] dark:bg-sky-500/10 p-4 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-sm"><Pause className="w-5 h-5" /></span>
                <span className="font-arabic text-[15px] font-bold text-foreground">دليل الوقف والابتداء</span>
              </div>
              <div className="text-xs text-muted-foreground">علامات الوقف في المصحف بشرحها وأمثلة من الآيات</div>
            </div>
          </Link>
        </div>

        {/* Resume Listening */}
        {inProgressSurahs.length > 0 && (
          <div className="mb-6 bg-primary/5 border border-primary/20 rounded-3xl p-4">
            <div className="text-sm text-primary font-arabic mb-3 flex items-center gap-2">
              <span>▶</span>
              <span>متابعة الاستماع</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {inProgressSurahs
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 5)
                .map((p) => {
                  const surah = SURAHS.find((s) => s.number === p.surahNumber);
                  if (!surah) return null;
                  const pct = Math.round((p.currentTime / p.duration) * 100);
                  return (
                    <Link key={p.surahNumber} href={`/surah/${p.surahNumber}`}>
                      <div className="bg-card border border-primary/30 rounded-xl px-3 py-2 hover:border-primary/60 transition-colors cursor-pointer min-w-[100px]">
                        <div className="font-arabic text-sm text-primary mb-1">{surah.name}</div>
                        <div className="w-full h-1 bg-muted rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{formatTime(p.currentTime)}</span>
                          <span>{pct}٪</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        )}

        {/* Classification Legend */}
        <div className="card-modern mb-6 overflow-hidden">
          <button
            onClick={() => setShowLegend(!showLegend)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="w-4 h-4 text-primary" />
              <span>تصنيف السور المكية والمدنية</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">مكية {meccanCount}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">مدنية {medinanCount}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">مختلف فيها {disputedCount}</span>
              <svg className={`w-4 h-4 text-muted-foreground transition-transform ${showLegend ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </button>

          {showLegend && (
            <div className="border-t border-border px-4 py-4 text-sm space-y-4 text-right">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-amber-50 dark:bg-amber-950/20 rounded-xl p-3 border border-amber-100 dark:border-amber-900">
                  <div className="font-arabic text-base text-amber-700 dark:text-amber-400 mb-1.5">السور المكية ({meccanCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">نزلت قبل الهجرة النبوية الشريفة. تركز على العقيدة والتوحيد والقصص وأحوال اليوم الآخر.</div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-3 border border-emerald-100 dark:border-emerald-900">
                  <div className="font-arabic text-base text-emerald-700 dark:text-emerald-400 mb-1.5">السور المدنية ({medinanCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">نزلت بعد الهجرة. تتناول التشريعات والأحكام والمعاملات وقضايا المجتمع الإسلامي.</div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-950/20 rounded-xl p-3 border border-purple-100 dark:border-purple-900">
                  <div className="font-arabic text-base text-purple-700 dark:text-purple-400 mb-1.5">مختلف فيها ({disputedCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">اختلف العلماء في تصنيفها مكيةً أو مدنية.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6 animate-fade-up" style={{ animationDelay: "320ms" }}>
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="ابحث عن سورة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-full pr-10 pl-4 py-3.5 text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2">
            {(["all", "meccan", "medinan", "disputed"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2.5 rounded-full text-sm font-sans transition-colors flex-1 sm:flex-none ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border hover:bg-muted text-foreground"
                }`}
              >
                {f === "all" ? "الكل" : f === "meccan" ? "مكية" : f === "medinan" ? "مدنية" : "مختلف فيها"}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted-foreground mb-4">{filtered.length} سورة</div>

        {/* Surah Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map((surah) => {
            const progress = allProgress[surah.number];
            const pct = progress ? Math.round((progress.currentTime / progress.duration) * 100) : 0;
            const done = isCompleted(surah.number);
            const audioUrl = buildAudioUrl(reciter, surah.number);

            return (
              <div key={surah.number} className="relative group">
                <Link href={`/surah/${surah.number}`}>
                  <div className={`surah-card card-modern p-4 cursor-pointer hover:shadow-md relative overflow-hidden ${
                    done
                      ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/10"
                      : "border-border hover:border-primary/50"
                  }`}>
                    {progress && !done && (
                      <div
                        className="absolute bottom-0 left-0 h-0.5 bg-primary/50"
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    {done && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400/60" />
                    )}

                    <div className="flex items-start justify-between mb-2">
                      <span className={`text-sm font-bold rounded-full w-8 h-8 flex items-center justify-center font-sans flex-shrink-0 ${
                        done
                          ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-primary/10 text-primary"
                      }`}>
                        {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : surah.number}
                      </span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        surah.revelationType === "Meccan"
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          : surah.revelationType === "Medinan"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                      }`}>
                        {surah.revelationType === "Meccan" ? "مكية" : surah.revelationType === "Medinan" ? "مدنية" : "مختلف فيها"}
                      </span>
                    </div>

                    <div className={`surah-name mb-1 text-center transition-colors ${
                      done
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-foreground group-hover:text-primary"
                    }`}>
                      {surah.name}
                    </div>

                    <div className="text-center">
                      {done ? (
                        <div className="text-xs text-emerald-600 dark:text-emerald-400">✓ مكتملة</div>
                      ) : progress ? (
                        <div className="text-xs text-primary">{pct}٪ مكتمل</div>
                      ) : (
                        <div className="text-xs text-muted-foreground">{surah.numberOfAyahs} آية</div>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Download button — floats over bottom-right of card.
                    Always visible: on a touch device there is no hover,
                    so a hover-only button never appears. */}
                <div className="absolute bottom-2 left-2 z-10">
                  <DownloadButton
                    surahNumber={surah.number}
                    surahName={surah.name}
                    reciterId={reciter.id}
                    reciterName={reciter.name}
                    audioUrl={audioUrl}
                    compact
                  />
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <div className="text-4xl mb-3">🔍</div>
            <div>لا توجد نتائج للبحث "{search}"</div>
          </div>
        )}
      </div>

      <footer className="text-center py-6 text-xs text-muted-foreground border-t border-border mt-8">
        <div>رواية قالون عن نافع — القرآن الكريم</div>
        <div className="mt-1 text-muted-foreground/60">مصدر الصوت: موقع القرآن الكريم</div>
      </footer>
    </div>
  );
}
