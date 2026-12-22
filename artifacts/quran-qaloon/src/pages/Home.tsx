import { useState, useMemo, useEffect, useRef, memo } from "react";
import {
  Menu, Search, X, BookOpen, BookMarked, Clock, HandHeart, Hash,
  CalendarDays, Sparkles, Heart, Ellipsis, Moon, Sun, ChevronLeft,
  ScrollText, Download, Users, ListMusic, Brain, Eye, CalendarCheck,
  Trophy, PenLine, GraduationCap, Target, Mic, Baby, BarChart3,
  ChartLine, History, Languages, Share2, Copy, Pause, ShieldCheck,
  CalendarClock, ListOrdered, Quote, Play,
} from "lucide-react";
import { SURAHS } from "@/data/surahs";
import { getVerseOfDay } from "@/data/verse-of-day";
import { formatHijriDate } from "@/data/hijri";
import { useKhatma } from "@/hooks/useKhatma";
import { useFavourites } from "@/hooks/useFavourites";
import { useWird } from "@/hooks/useWird";
import {
  getNextPrayerForCoords, getActiveLocation, formatPrayerTime,
  formatCountdown, PRAYER_NAMES, ensurePrayerRemindersScheduled,
  refreshLocationIfStale, isPrayerReminderEnabled, isExactAlarmGranted,
  openExactAlarmSettingsPage,
} from "@/data/prayer-times";
import { refreshAfterPrayerAthkar } from "@/hooks/useAthkarReminders";
import { Capacitor } from "@capacitor/core";
import { getLastJamahiriyaPage } from "@/data/jamahiriya";
import AnnouncementBar from "@/components/AnnouncementBar";
import { Link, useLocation } from "wouter";

interface HomeProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

/* شعار التطبيق مرسومًا: مصحف مفتوح وهلال — زمردي وذهبي كهوية التطبيق. */
function AppEmblem({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="#01493E" />
      <rect x="1.5" y="1.5" width="45" height="45" rx="12" fill="none" stroke="#D9A92C" strokeWidth="1.6" />
      <path d="M24 15c-3-2.6-7.4-3.6-12-3.4v21c4.6-.2 9 .8 12 3.4 3-2.6 7.4-3.6 12-3.4v-21c-4.6-.2-9 .8-12 3.4Z" fill="#F7EFDA" />
      <path d="M24 15v21" stroke="#D9A92C" strokeWidth="1.6" />
      <path d="M15.5 17.5c2.4-.1 4.6.4 6.5 1.6M15.5 22c2.4-.1 4.6.4 6.5 1.6M15.5 26.5c2.4-.1 4.6.4 6.5 1.6M32.5 17.5c-2.4-.1-4.6.4-6.5 1.6M32.5 22c-2.4-.1-4.6.4-6.5 1.6M32.5 26.5c-2.4-.1-4.6.4-6.5 1.6" stroke="#0A7D5C" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <path d="M31.5 6.2a4.6 4.6 0 1 0 3.4 7.6 5.6 5.6 0 0 1-3.4-7.6Z" fill="#F2CE6B" />
    </svg>
  );
}

/**
 * مشهد بطاقة الآية (الويدج): مسجد عند الغروب مرسوم بـ SVG داخل الكود —
 * يعمل دون إنترنت، لا صور خارجية. سماء فاتحة في الأعلى ليبقى نص الآية
 * الداكن مقروءًا كما في الواجهة المرجعية، وصورة المسجد في الأسفل.
 */
function MosqueSunsetScene() {
  return (
    <svg
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BFE3F2" />
          <stop offset="42%" stopColor="#FDE9C8" />
          <stop offset="72%" stopColor="#F7B267" />
          <stop offset="100%" stopColor="#E8835A" />
        </linearGradient>
        <radialGradient id="heroSun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF6D8" />
          <stop offset="55%" stopColor="#FFE9A8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="200" fill="url(#heroSky)" />
      <circle cx="322" cy="118" r="58" fill="url(#heroSun)" />
      <circle cx="322" cy="118" r="21" fill="#FFF3C4" opacity="0.95" />
      {/* غيوم */}
      <g fill="#FFFFFF" opacity="0.55">
        <ellipse cx="70" cy="42" rx="42" ry="9" />
        <ellipse cx="104" cy="34" rx="28" ry="7" />
        <ellipse cx="300" cy="30" rx="46" ry="8" />
        <ellipse cx="196" cy="52" rx="34" ry="6" opacity="0.7" />
      </g>
      {/* طيور */}
      <g stroke="#5B4636" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.75">
        <path d="M52 66q5-5 10 0q5-5 10 0" />
        <path d="M84 78q4-4 8 0q4-4 8 0" />
        <path d="M330 58q4-4 8 0q4-4 8 0" />
      </g>
      {/* أفق بعيد */}
      <path
        d="M0 168 L0 150 L26 150 L26 138 L40 138 L40 150 L64 150 L64 142 L96 142 L96 152 L128 152 L128 144 L160 144 L160 154 L240 154 L240 144 L272 144 L272 152 L304 152 L304 142 L336 142 L336 150 L362 150 L362 140 L378 140 L378 150 L400 150 L400 168 Z"
        fill="#8A5A44"
        opacity="0.45"
      />
      {/* المسجد */}
      <g fill="#063F35">
        {/* مئذنة يمين */}
        <rect x="330" y="86" width="9" height="86" />
        <rect x="325" y="104" width="19" height="5" rx="2" />
        <rect x="326" y="126" width="17" height="5" rx="2" />
        <path d="M334.5 62 L342 86 L327 86 Z" />
        <rect x="333.6" y="52" width="1.8" height="12" />
        {/* مئذنة يسار */}
        <rect x="61" y="86" width="9" height="86" />
        <rect x="56" y="104" width="19" height="5" rx="2" />
        <rect x="57" y="126" width="17" height="5" rx="2" />
        <path d="M65.5 62 L73 86 L58 86 Z" />
        <rect x="64.6" y="52" width="1.8" height="12" />
        {/* قباب جانبية */}
        <path d="M96 172 v-22 a24 24 0 0 1 48 0 v22 Z" />
        <path d="M256 172 v-22 a24 24 0 0 1 48 0 v22 Z" />
        <rect x="118.8" y="118" width="2.4" height="10" />
        <rect x="278.8" y="118" width="2.4" height="10" />
        {/* القبة الكبرى */}
        <path d="M148 172 v-26 a52 46 0 0 1 104 0 v26 Z" />
        <path d="M200 96 c3 6 3 10 0 14 c-3-4-3-8 0-14Z" />
        <rect x="198.8" y="80" width="2.4" height="18" />
        {/* جسم المسجد */}
        <rect x="84" y="158" width="232" height="20" />
        <rect x="40" y="168" width="320" height="14" />
      </g>
      {/* أهلة ذهبية */}
      <g fill="#F2CE6B">
        <path d="M203.5 72a6 6 0 1 0 4.4 9.8 7.2 7.2 0 0 1-4.4-9.8Z" />
        <path d="M68.6 44a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" />
        <path d="M337.6 44a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" />
      </g>
      {/* نوافذ مضيئة */}
      <g fill="#F2CE6B" opacity="0.95">
        <path d="M192 178 v-9 a8 8 0 0 1 16 0 v9 Z" />
        <path d="M158 178 v-7 a6 6 0 0 1 12 0 v7 Z" />
        <path d="M230 178 v-7 a6 6 0 0 1 12 0 v7 Z" />
        <path d="M112 178 v-6 a5 5 0 0 1 10 0 v6 Z" />
        <path d="M278 178 v-6 a5 5 0 0 1 10 0 v6 Z" />
        <circle cx="65.5" cy="118" r="2.4" />
        <circle cx="334.5" cy="118" r="2.4" />
      </g>
      {/* أشجار أمامية */}
      <g fill="#052E27">
        <path d="M0 200 v-16 q30-12 62-4 q40-10 84 0 q54-10 108 0 q54-10 84 0 q34-8 62 2 v18 Z" />
        <circle cx="26" cy="178" r="13" />
        <circle cx="374" cy="176" r="15" />
        <circle cx="348" cy="184" r="10" />
        <circle cx="52" cy="186" r="9" />
      </g>
    </svg>
  );
}

/* آيات بطاقة الويدج: تُقرأ من النص المضمّن برواية قالون، لا تُكتب يدويًا. */
const HERO_VERSES: Array<[number, number]> = [
  [94, 6],
  [2, 152],
  [55, 13],
  [13, 28],
];

interface TileDef {
  label: string;
  icon: typeof BookOpen;
  color: string;
  href?: string;
  action?: "drawer";
}

interface DrawerItem {
  label: string;
  icon: typeof BookOpen;
  color: string;
  href: string;
  badge?: string;
}

interface DrawerGroup {
  title: string;
  items: DrawerItem[];
}

/**
 * الرئيسية (1.0.125) على هيئة الواجهة المرجعية بالضبط:
 * شريط علوي أبيض (ثلاث شرطات • الشعار والاسم • بحث)، لوحة الأخبار
 * نحيفة تحته (لا تُخفى أبدًا)، بطاقة آية كبيرة بمشهد مسجد عند الغروب
 * ونقاط تنقّل، شريط الصلاة القادمة، شبكة ٣×٣ من البلاطات البيضاء
 * بأيقونات ملوّنة، ثم آية اليوم. كل ما عداها في قائمة الثلاث شرطات.
 * الشريط السفلي مخفي في الرئيسية فقط (كما في المرجع) وباقٍ في بقية
 * الصفحات.
 */
type QuranTextModule = typeof import("@/data/quran-text");
let quranTextPromise: Promise<QuranTextModule> | null = null;
/** نص القرآن (1.4MB) يُحمَّل بعد أول رسم حتى لا يؤخر بدء التشغيل. */
function loadQuranText(): Promise<QuranTextModule> {
  quranTextPromise ??= import("@/data/quran-text");
  return quranTextPromise;
}
function useQuranText(): QuranTextModule | null {
  const [mod, setMod] = useState<QuranTextModule | null>(null);
  useEffect(() => {
    let alive = true;
    const idle = (window as any).requestIdleCallback as
      | ((cb: () => void, opts?: { timeout: number }) => number)
      | undefined;
    const run = () =>
      loadQuranText()
        .then((m) => { if (alive) setMod(m); })
        .catch(() => {});
    if (idle) idle(run, { timeout: 1500 });
    else run();
    return () => { alive = false; };
  }, []);
  return mod;
}

/**
 * ودجت الآية المتحرك (1.0.126): مشهد المسجد ينجرف ببطء (Ken Burns
 * بتحويلات GPU)، والآيات تتبدل بانزلاق وتلاشٍ ناعم، والمؤقّت معزول
 * هنا فلا تُعاد رسم الرئيسية كلها، ويتوقف والصفحة مخفية.
 */
const HeroWidget = memo(function HeroWidget() {
  const [, navigate] = useLocation();
  const quran = useQuranText();
  const [heroIndex, setHeroIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const activeLoc = getActiveLocation();

  const heroSlides = useMemo(() => {
    if (!quran) return [];
    return HERO_VERSES.map(([surah, ayah]) => {
      const a = quran.getAyah(surah, ayah);
      const s = SURAHS.find((x) => x.number === surah);
      return {
        surah,
        ayah,
        text: a ? quran.displayAyahText(surah, ayah, a.text) : "",
        surahName: s?.name ?? "",
      };
    }).filter((v) => v.text);
  }, [quran]);
  const hero = heroSlides[heroIndex % Math.max(heroSlides.length, 1)];

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setHeroIndex((i) => (i + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [heroSlides.length]);

  return (
    <div
      className="relative rounded-[1.6rem] overflow-hidden shadow-[0_10px_24px_-16px_rgb(1_73_62/0.5)] mb-3 cursor-pointer select-none"
      style={{ height: 176 }}
      onClick={() => hero && navigate(`/surah/${hero.surah}?ayah=${hero.ayah}`)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null || heroSlides.length < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) < 40) return;
        setHeroIndex((i) =>
          dx > 0
            ? (i + 1) % heroSlides.length
            : (i - 1 + heroSlides.length) % heroSlides.length
        );
      }}
      role="button"
      aria-label="آية — اضغط للانتقال إليها"
    >
      <div className="hero-kenburns absolute inset-0">
        <MosqueSunsetScene />
      </div>
      {/* مناطق ثابتة (1.0.127): الآية في منطقة السماء بعيدًا عن
          المئذنتين، والمرجع والتاريخ في صف واحد أسفلها، والنقاط
          في الأسفل — لا تراكب مهما طالت الآية أو تحرك المشهد. */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-center px-16 pt-2" style={{ height: 112 }}>
        <div
          key={heroIndex}
          className="hero-verse-in quran-text text-center rounded-[2rem] px-3 py-1"
          dir="rtl"
          style={{
            color: "#123B33",
            fontSize:
              hero && hero.text.length > 90
                ? "1.02rem"
                : hero && hero.text.length > 38
                  ? "1.22rem"
                  : "1.55rem",
            lineHeight: 1.95,
            background:
              "radial-gradient(ellipse 90% 100% at 50% 50%, rgba(255,248,225,0.82) 0%, rgba(255,248,225,0.45) 55%, rgba(255,248,225,0) 78%)",
            textShadow: "0 1px 2px rgba(255,248,225,0.9)",
          }}
        >
          {hero ? `﴿ ${hero.text} ﴾` : "﴿ … ﴾"}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-8 flex items-center justify-center gap-2 px-3">
        <span
          className="text-[12.5px] font-bold px-2.5 py-0.5 rounded-full text-white shrink-0"
          style={{ background: "rgba(6,63,53,0.72)" }}
        >
          {hero ? `[${hero.surahName}: ${toArabicNum(hero.ayah)}]` : "…"}
        </span>
        <span
          className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-white/80 truncate"
          style={{ color: "#5B4636" }}
        >
          {formatHijriDate(new Date())} — {activeLoc.label}
        </span>
      </div>
      <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
        {(heroSlides.length ? heroSlides : HERO_VERSES).map((_, i) => (
          <button
            key={i}
            aria-label={`الآية ${i + 1}`}
            onClick={(e) => {
              e.stopPropagation();
              setHeroIndex(i);
            }}
            className={`h-2 rounded-full transition-[width,background-color] duration-300 ${
              i === heroIndex % Math.max(heroSlides.length, 1)
                ? "w-5 bg-white shadow"
                : "w-2 bg-white/55"
            }`}
          />
        ))}
      </div>
    </div>
  );
});

/** شريط الصلاة القادمة — مؤقّت الثانية معزول هنا (1.0.126). */
const NextPrayerStrip = memo(function NextPrayerStrip() {
  const [now, setNow] = useState(() => new Date());
  const [exactAlarmDenied, setExactAlarmDenied] = useState(false);
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 1000);
    if (Capacitor.isNativePlatform() && isPrayerReminderEnabled()) {
      isExactAlarmGranted()
        .then((ok) => setExactAlarmDenied(!ok))
        .catch(() => {});
    }
    return () => window.clearInterval(t);
  }, []);
  const activeLoc = getActiveLocation();
  const nextPrayer = getNextPrayerForCoords(now, activeLoc.lat, activeLoc.lng);
  return (
    <>
      <Link href="/prayer-times">
        <div
          className="rounded-2xl px-4 py-2 mb-3 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform shadow-[0_8px_18px_-12px_rgb(1_73_62/0.65)]"
          style={{ background: "linear-gradient(120deg,#01493E,#0A7D5C)" }}
        >
          <div className="flex items-center gap-2.5 text-white min-w-0">
            <Clock className="w-5 h-5 shrink-0" style={{ color: "#F2CE6B" }} />
            <span className="font-bold text-[15px] truncate">
              القادمة: {PRAYER_NAMES[nextPrayer.key]}
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F2CE6B] text-emerald-950 shrink-0 tabular-nums">
              متبقٍّ {formatCountdown(nextPrayer.time.getTime() - now.getTime())}
            </span>
          </div>
          <div className="text-white text-xl font-bold tabular-nums shrink-0">
            {formatPrayerTime(nextPrayer.time)}
          </div>
        </div>
      </Link>
      {exactAlarmDenied && (
        <button
          onClick={openExactAlarmSettingsPage}
          className="w-full text-center text-xs font-bold text-destructive underline underline-offset-2 -mt-1.5 mb-3"
        >
          الأذان الكامل غير مفعّل — اضغط لفتحه
        </button>
      )}
    </>
  );
});

/** زخرفة زاوية إسلامية لقالب آية اليوم (1.0.129). */
function VerseCorner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`absolute w-12 h-12 pointer-events-none ${className}`} aria-hidden="true">
      <path d="M4 60 V22 Q4 4 22 4 H60" fill="none" stroke="#D9A92C" strokeWidth="2" />
      <path d="M11 60 V26 Q11 11 26 11 H60" fill="none" stroke="#D9A92C" strokeWidth="1" opacity="0.65" />
      <path d="M20 6 L24 14 L32 18 L24 22 L20 30 L16 22 L8 18 L16 14 Z" fill="#0A7D5C" stroke="#D9A92C" strokeWidth="1" />
      <circle cx="20" cy="18" r="2.6" fill="#F2CE6B" />
    </svg>
  );
}

/** آية اليوم — قالب احترافي (1.0.129): إطار ذهبي مزدوج وزخارف زوايا
 *  ومدالية، مرجع في حبة، وزرا استماع ومشاركة. الضغط ينقل إلى الآية. */
const VerseOfDayCard = memo(function VerseOfDayCard() {
  const quran = useQuranText();
  const [, navigate] = useLocation();
  const verseOfDay = useMemo(() => getVerseOfDay(new Date()), []);
  const verseSurah = SURAHS.find((s) => s.number === verseOfDay.surah);
  const verseAyah = quran?.getAyah(verseOfDay.surah, verseOfDay.ayah);
  const verseText = verseAyah && quran
    ? quran.displayAyahText(verseOfDay.surah, verseOfDay.ayah, verseAyah.text)
    : "…";
  const ref = verseSurah ? `${verseSurah.name} ﴿${toArabicNum(verseOfDay.ayah)}﴾` : "";
  const share = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const text = `﴿${verseText}﴾\n[${ref}] — ترتيل ليبيا، رواية قالون عن نافع`;
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch { /* ألغى المستخدم المشاركة */ }
  };
  return (
    <div>
      <div className="flex items-center gap-3 mb-2.5">
        <span className="text-[15px] font-extrabold text-foreground">آية اليوم</span>
        <span className="flex-1 h-px bg-gradient-to-l from-transparent via-[#D9A92C]/70 to-transparent" />
        <svg width="16" height="16" viewBox="0 0 52 52" aria-hidden="true"><path d="M26 3 L32 14 L44 10 L41 22 L50 26 L41 30 L44 42 L32 38 L26 49 L20 38 L8 42 L11 30 L2 26 L11 22 L8 10 L20 14 Z" fill="#0A7D5C" stroke="#D9A92C" strokeWidth="2" /></svg>
      </div>
      <Link href={`/surah/${verseOfDay.surah}?ayah=${verseOfDay.ayah}`}>
        <div className="verse-day-card overflow-hidden cursor-pointer active:scale-[0.99] transition-transform">
          <div className="verse-day-pattern absolute inset-0" aria-hidden="true" />
          <VerseCorner className="top-1 right-1" />
          <VerseCorner className="top-1 left-1 -scale-x-100" />
          <VerseCorner className="bottom-1 right-1 -scale-y-100" />
          <VerseCorner className="bottom-1 left-1 -scale-100" />
          <div className="relative px-7 pt-5 pb-4 flex flex-col items-center text-center">
            <svg width="54" height="54" viewBox="0 0 52 52" aria-hidden="true" className="drop-shadow-[0_4px_8px_rgb(1_73_62/0.35)]">
              <path d="M26 2 L32.5 13.5 L45 9.5 L41.5 22 L51 26 L41.5 30 L45 42.5 L32.5 38.5 L26 50 L19.5 38.5 L7 42.5 L10.5 30 L1 26 L10.5 22 L7 9.5 L19.5 13.5 Z" fill="#01493E" stroke="#D9A92C" strokeWidth="1.6" />
              <circle cx="26" cy="26" r="11" fill="#F7EFDA" stroke="#D9A92C" strokeWidth="1.4" />
              <path d="M26 19c-1.8-1.6-4.4-2.2-7-2.1v12.4c2.6-.1 5.2.5 7 2.1 1.8-1.6 4.4-2.2 7-2.1V16.9c-2.6-.1-5.2.5-7 2.1Z" fill="#0A7D5C" />
              <path d="M26 19v12.4" stroke="#D9A92C" strokeWidth="1.1" />
            </svg>
            <div className="quran-text verse-day-text mt-2" dir="rtl" style={{ fontSize: "1.55rem", lineHeight: 2.05 }}>
              ﴿{verseText}﴾
            </div>
            <div className="verse-day-ref mt-2.5 px-4 py-1 rounded-full text-[13px] font-extrabold shadow-[0_4px_10px_-4px_rgb(1_73_62/0.6)]">
              سورة {ref}
            </div>
            <div className="mt-3.5 flex items-center gap-2.5">
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/surah/${verseOfDay.surah}?ayah=${verseOfDay.ayah}&play=1`); }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-bold text-white shadow-[0_4px_10px_-4px_rgb(1_73_62/0.7)]"
                style={{ background: "linear-gradient(135deg,#0A7D5C,#01493E)" }}
              >
                <Play className="w-3.5 h-3.5" /> استمع للآية
              </button>
              <button
                onClick={share}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-bold border border-[#D9A92C]/80 verse-day-text bg-white/40 dark:bg-white/5"
              >
                <Share2 className="w-3.5 h-3.5" /> مشاركة
              </button>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
});

export default function Home({ darkMode, toggleDarkMode }: HomeProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { totalCompleted, isKhatmaComplete } = useKhatma();
  const { count: favouritesCount } = useFavourites();
  const { startPage, endPage, streak, todayDone } = useWird();
  const khatmaPct = Math.round((totalCompleted / 114) * 100);

  // تحديث الموقع والأذان عند فتح التطبيق (كما كان) — الأذان فورًا،
  // والباقي في وقت الخمول حتى لا ينافس أول رسم (1.0.126).
  useEffect(() => {
    ensurePrayerRemindersScheduled().catch(() => {});
    const idle = (window as any).requestIdleCallback as
      | ((cb: () => void, opts?: { timeout: number }) => number)
      | undefined;
    const run = () => {
      refreshLocationIfStale().catch(() => {});
      refreshAfterPrayerAthkar().catch(() => {});
      import("@/lib/widget-data").then((m) => m.updateWidgetData()).catch(() => {});
    };
    if (idle) idle(run, { timeout: 3000 });
    else window.setTimeout(run, 1200);
  }, []);

  // قفل تمرير الصفحة والقائمة مفتوحة.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const lastMushafPage = getLastJamahiriyaPage();

  const tiles: TileDef[] = useMemo(() => [
    { label: "القرآن الكريم", icon: BookOpen, color: "#059669", href: `/reading/${lastMushafPage}` },
    { label: "التفسير", icon: BookMarked, color: "#2563EB", href: "/compare-tafsir" },
    { label: "مواقيت الصلاة", icon: Clock, color: "#EA580C", href: "/prayer-times" },
    { label: "الأذكار", icon: HandHeart, color: "#7C3AED", href: "/athkar" },
    { label: "التسبيح", icon: Hash, color: "#DC2626", href: "/tasbeeh" },
    { label: "التقويم الهجري", icon: CalendarDays, color: "#0D9488", href: "/hijri-calendar" },
    { label: "الأدعية", icon: Sparkles, color: "#D97706", href: "/duas" },
    { label: "المفضلة", icon: Heart, color: "#DB2777", href: "/favourites" },
    { label: "المزيد", icon: Ellipsis, color: "#6B7280", action: "drawer" },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [lastMushafPage]);

  const drawerGroups: DrawerGroup[] = useMemo(() => [
    {
      title: "القرآن والقراءة",
      items: [
        { label: "فهرس السور", icon: ListOrdered, color: "#059669", href: "/surahs" },
        { label: "المصحف — وضع القراءة", icon: BookOpen, color: "#047857", href: `/reading/${lastMushafPage}`, badge: lastMushafPage > 1 ? `صفحة ${lastMushafPage}` : undefined },
        { label: "وردي اليومي", icon: CalendarCheck, color: "#D97706", href: "/wird", badge: todayDone ? "✓ أُكمل" : startPage === endPage ? `صفحة ${startPage}` : `${startPage} – ${endPage}` },
        { label: "الأجزاء", icon: BookOpen, color: "#0D9488", href: "/juz" },
        { label: "الأحزاب وآيات السجدة", icon: BookOpen, color: "#7C3AED", href: "/hizb" },
        { label: "المفضلة", icon: Heart, color: "#DB2777", href: "/favourites", badge: favouritesCount > 0 ? `${favouritesCount}` : undefined },
        { label: "القرّاء", icon: Users, color: "#4F46E5", href: "/reciters" },
        { label: "اسمع الآية بسبعة قرّاء", icon: Users, color: "#6366F1", href: "/reciter-compare" },
        { label: "قوائم التشغيل الصوتية", icon: ListMusic, color: "#E11D48", href: "/playlists" },
        { label: "التحميلات", icon: Download, color: "#0284C7", href: "/downloads" },
        { label: "البحث في القرآن", icon: Search, color: "#E11D48", href: "/search" },
        { label: "بحث داخل التفسير", icon: Search, color: "#0F766E", href: "/tafsir-search" },
        { label: "التفسير المقارن", icon: Languages, color: "#0891B2", href: "/compare-tafsir" },
        { label: "ترتيب النزول", icon: Hash, color: "#D97706", href: "/revelation-order" },
        { label: "فضائل السور", icon: Sparkles, color: "#CA8A04", href: "/fadael" },
        { label: "خريطة مواضيع القرآن", icon: Share2, color: "#7C3AED", href: "/topic-map" },
        { label: "المتشابهات", icon: Copy, color: "#E11D48", href: "/mutashabihat" },
        { label: "قصص الأنبياء", icon: ScrollText, color: "#EA580C", href: "/prophets" },
        { label: "إحصائيات القرآن العميقة", icon: Hash, color: "#C026D3", href: "/deep-stats" },
        { label: "دليل الوقف والابتداء", icon: Pause, color: "#0284C7", href: "/waqf-guide" },
      ],
    },
    {
      title: "الحفظ والتجويد",
      items: [
        { label: "الحفظ الذكي", icon: Brain, color: "#059669", href: "/hifz" },
        { label: "مدرّب الحفظ", icon: Eye, color: "#D97706", href: "/hifz-trainer" },
        { label: "خطة حفظ القرآن", icon: CalendarCheck, color: "#047857", href: "/hifz-plan" },
        { label: "تحدي الحفظ", icon: Trophy, color: "#D97706", href: "/hifz-challenge" },
        { label: "اختبار الكتابة من الحفظ", icon: PenLine, color: "#EA580C", href: "/writing-test" },
        { label: "دروس التجويد", icon: GraduationCap, color: "#0284C7", href: "/tajweed-lessons" },
        { label: "تدريب أحكام التجويد", icon: Target, color: "#7C3AED", href: "/tajweed-drills" },
        { label: "مخارج الحروف", icon: Mic, color: "#0891B2", href: "/makharij" },
        { label: "وضع الأطفال", icon: Baby, color: "#DB2777", href: "/kids" },
      ],
    },
    {
      title: "العبادة",
      items: [
        { label: "مواقيت الصلاة والأذان", icon: Clock, color: "#EA580C", href: "/prayer-times" },
        { label: "جدول مواقيت الشهر", icon: CalendarClock, color: "#475569", href: "/monthly-prayer" },
        { label: "الأذكار", icon: HandHeart, color: "#7C3AED", href: "/athkar" },
        { label: "الأدعية", icon: Sparkles, color: "#D97706", href: "/duas" },
        { label: "التسبيح", icon: Hash, color: "#DC2626", href: "/tasbeeh" },
        { label: "أسماء الله الحسنى", icon: Sparkles, color: "#4F46E5", href: "/asma" },
        { label: "الرقية الشرعية", icon: ShieldCheck, color: "#0F766E", href: "/ruqyah" },
        { label: "التقويم الهجري", icon: CalendarDays, color: "#0D9488", href: "/hijri-calendar" },
      ],
    },
    {
      title: "تقدّمي",
      items: [
        { label: "سجل الختمات", icon: History, color: "#059669", href: "/khatma-history", badge: `${khatmaPct}٪` },
        { label: "إحصائياتي", icon: BarChart3, color: "#0284C7", href: "/stats" },
        { label: "تحليلات القراءة", icon: ChartLine, color: "#0EA5E9", href: "/analytics" },
      ],
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [lastMushafPage, todayDone, startPage, endPage, favouritesCount, khatmaPct]);

  return (
    <div className="min-h-screen bg-background">
      {/* الشريط العلوي الأبيض: ثلاث شرطات • الشعار والاسم • بحث */}
      <header className="sticky top-0 z-20 home-topbar">
        <div className="max-w-md mx-auto px-3 pb-2.5 flex items-center justify-between relative">
          <button
            onClick={() => setDrawerOpen(true)}
            className="p-2.5 rounded-full hover:bg-muted transition-colors active:scale-95"
            title="كل الأقسام"
            aria-label="فتح قائمة كل الأقسام"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="absolute inset-x-0 flex items-center justify-center gap-2 pointer-events-none">
            <AppEmblem size={38} />
            <span className="text-[1.35rem] font-extrabold leading-none text-foreground">
              ترتيل <span className="text-[#0A7D5C]">ليبيا</span>
            </span>
          </div>
          <Link href="/search">
            <button
              className="p-2.5 rounded-full hover:bg-muted transition-colors active:scale-95"
              title="البحث في القرآن"
              aria-label="البحث في القرآن"
            >
              <Search className="w-6 h-6" />
            </button>
          </Link>
        </div>
      </header>

      <div className="max-w-md mx-auto px-4 pt-3 pb-4">
        {/* لوحة الأخبار — نحيفة هنا ولا تُخفى أبدًا */}
        <AnnouncementBar slim />

        {/* بطاقة الآية المتحركة (الويدج) */}
        <HeroWidget />

        <NextPrayerStrip />

        {/* شبكة ٣×٣ */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {tiles.map(({ label, icon: Icon, color, href, action }) => {
            const inner = (
              <div className="bg-card border border-border rounded-[1.4rem] shadow-[0_4px_12px_-8px_rgb(1_73_62/0.35)] h-[76px] flex flex-col items-center justify-center gap-1 px-1 cursor-pointer active:scale-[0.96] transition-transform">
                <Icon className="w-9 h-9" style={{ color }} strokeWidth={1.9} />
                <span className="text-[13px] font-bold text-foreground leading-tight text-center">
                  {label}
                </span>
              </div>
            );
            return action === "drawer" ? (
              <button key={label} onClick={() => setDrawerOpen(true)} aria-label="المزيد — كل الأقسام">
                {inner}
              </button>
            ) : (
              <Link key={label} href={href!}>
                {inner}
              </Link>
            );
          })}
        </div>

        {/* آية اليوم */}
        <VerseOfDayCard />

        <div className="text-center text-[11px] text-muted-foreground mt-4">
          رواية قالون عن نافع — القرآن الكريم
        </div>
      </div>

      {/* قائمة الثلاث شرطات: كل الأقسام */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-label="كل الأقسام">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="drawer-panel absolute top-0 bottom-0 right-0 w-[86%] max-w-sm bg-background shadow-2xl flex flex-col overflow-hidden">
            {/* رأس القائمة */}
            <div
              className="px-4 pb-4 text-white relative overflow-hidden shrink-0"
              style={{
                background: "linear-gradient(130deg,#01493E,#0A7D5C)",
                paddingTop: "max(2.25rem, calc(env(safe-area-inset-top, 0px) + 1.25rem))",
              }}
            >
              <div className="hero-pattern absolute inset-0 pointer-events-none" />
              <div className="relative flex items-center gap-3">
                <AppEmblem size={46} />
                <div className="flex-1 min-w-0">
                  <div className="text-lg font-extrabold leading-tight">ترتيل ليبيا</div>
                  <div className="text-[11.5px] text-white/80 leading-tight">
                    القرآن الكريم برواية قالون عن نافع
                  </div>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors active:scale-95"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative mt-3.5 bg-white/15 rounded-2xl px-3.5 py-2.5">
                <div className="flex items-center justify-between text-[12.5px] font-bold">
                  <span>{isKhatmaComplete ? "🎉 أتممت الختمة" : "ختمة القرآن الكريم"}</span>
                  <span className="tabular-nums">{totalCompleted}/114 · {khatmaPct}٪</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/25 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#F2CE6B] transition-[width] duration-500"
                    style={{ width: `${khatmaPct}%` }}
                  />
                </div>
                <div className="text-[11.5px] text-white/85 mt-1.5">
                  {todayDone
                    ? "✓ ورد اليوم مكتمل"
                    : `ورد اليوم: ${startPage === endPage ? `صفحة ${startPage}` : `الصفحات ${startPage} – ${endPage}`}`}
                  {streak > 0 && ` · 🔥 ${streak} ${streak === 1 ? "يوم" : streak === 2 ? "يومين" : "أيام"}`}
                </div>
              </div>
            </div>

            {/* الأقسام */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3" style={{ WebkitOverflowScrolling: "touch", transform: "translateZ(0)" }}>
              {drawerGroups.map((group) => (
                <div key={group.title} className="mb-4">
                  <div className="section-label text-sm px-1.5 mb-1.5">{group.title}</div>
                  <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-[0_4px_12px_-8px_rgb(1_73_62/0.3)]">
                    {group.items.map(({ label, icon: Icon, color, href, badge }, i) => (
                      <Link key={label} href={href}>
                        <button
                          onClick={() => setDrawerOpen(false)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-right hover:bg-muted/60 active:bg-muted transition-colors ${
                            i > 0 ? "border-t border-border/70" : ""
                          }`}
                        >
                          <span
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                            style={{ background: `${color}1F`, color }}
                          >
                            <Icon className="w-5 h-5" strokeWidth={2} />
                          </span>
                          <span className="flex-1 text-[14.5px] font-bold text-foreground leading-snug">
                            {label}
                          </span>
                          {badge && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                              {badge}
                            </span>
                          )}
                          <ChevronLeft className="w-4 h-4 text-muted-foreground shrink-0" />
                        </button>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              {/* التطبيق */}
              <div className="mb-2">
                <div className="section-label text-sm px-1.5 mb-1.5">التطبيق</div>
                <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-[0_4px_12px_-8px_rgb(1_73_62/0.3)]">
                  <button
                    onClick={toggleDarkMode}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-right hover:bg-muted/60 active:bg-muted transition-colors"
                  >
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#4755691F", color: "#475569" }}>
                      {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </span>
                    <span className="flex-1 text-[14.5px] font-bold text-foreground">
                      {darkMode ? "الوضع النهاري" : "الوضع الليلي"}
                    </span>
                  </button>
                  <div className="flex items-center gap-3 px-3.5 py-2.5 border-t border-border/70">
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#01493E1F", color: "#01493E" }}>
                      <Quote className="w-5 h-5" />
                    </span>
                    <span className="flex-1 text-[14.5px] font-bold text-foreground">حول التطبيق</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      الإصدار 1.0.129
                    </span>
                  </div>
                </div>
                <div className="text-center text-[11px] text-muted-foreground mt-3 pb-2">
                  رواية قالون عن نافع — يعمل دون إنترنت
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
