import { useState, useMemo, useEffect, useRef, memo } from "react";
import {
  Menu, Search, X, BookOpen, BookMarked, Clock, HandHeart, Hash,
  CalendarDays, Sparkles, Heart, Ellipsis, Moon, Sun, ChevronLeft,
  ScrollText, Download, Users, ListMusic, Brain, Eye, CalendarCheck,
  Trophy, PenLine, GraduationCap, Target, Mic, Baby, BarChart3,
  ChartLine, History, Languages, Share2, Copy, Pause, ShieldCheck,
  CalendarClock, ListOrdered, Quote, Play, SunMoon, RefreshCw, CheckCircle2,
} from "lucide-react";
import { SURAHS } from "@/data/surahs";
import { getVerseOfDay } from "@/data/verse-of-day";
import { formatHijriDate } from "@/data/hijri";
import { useKhatma } from "@/hooks/useKhatma";
import { useFavourites } from "@/hooks/useFavourites";
import { useWird } from "@/hooks/useWird";
import {
  getNextPrayerForCoords, getActiveLocation, formatPrayerTime,
  formatCountdownPrecise, PRAYER_NAMES, ensurePrayerRemindersScheduled,
  refreshLocationIfStale, isPrayerReminderEnabled, isExactAlarmGranted,
  openExactAlarmSettingsPage,
} from "@/data/prayer-times";
import { refreshAfterPrayerAthkar } from "@/hooks/useAthkarReminders";
import { Capacitor } from "@capacitor/core";
import { getLastJamahiriyaPage } from "@/data/jamahiriya";
import AnnouncementBar, { UpdateSheet } from "@/components/AnnouncementBar";
import {
  checkForUpdateDetailed, CURRENT_VERSION_NAME, type UpdateInfo,
} from "@/lib/appUpdate";
import { HeroSceneArt, HERO_SCENE_DARK } from "@/components/HeroScenes";
import { heroPairsForDate } from "@/lib/heroDaily";
import type { ThemeMode } from "@/lib/theme";
import { shareText } from "@/lib/shareText";
import { Link, useLocation } from "wouter";

interface HomeProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}


/** زر «التحقق من التحديثات» في القائمة (1.0.133): فحص فوري عند الضغط. */
function UpdateCheckButton() {
  const [state, setState] = useState<"idle" | "checking" | "latest" | "error">("idle");
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const run = async () => {
    if (state === "checking") return;
    setState("checking");
    const r = await checkForUpdateDetailed(true);
    if (r.status === "update") {
      setUpdate(r.update);
      setState("idle");
    } else {
      setState(r.status);
    }
  };
  return (
    <>
      <button
        onClick={() => void run()}
        className="w-full flex items-center gap-3 px-3.5 py-2.5 border-t border-border/70 text-right active:scale-[0.99] transition-transform"
        aria-label="التحقق من التحديثات"
      >
        <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#0A7D5C1F", color: "#0A7D5C" }}>
          {state === "latest"
            ? <CheckCircle2 className="w-5 h-5" />
            : <RefreshCw className={`w-5 h-5 ${state === "checking" ? "animate-spin" : ""}`} />}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14.5px] font-bold text-foreground">التحقق من التحديثات</span>
          <span className="block text-[11.5px] text-muted-foreground leading-snug">
            {state === "checking" ? "جارٍ التحقق…"
              : state === "latest" ? `أنت على أحدث نسخة ${CURRENT_VERSION_NAME}`
              : state === "error" ? "تعذّر التحقق — تحقق من الإنترنت واضغط مجددًا"
              : "اضغط للتحقق فورًا من وجود تحديث جديد"}
          </span>
        </span>
      </button>
      {update && <UpdateSheet update={update} onClose={() => setUpdate(null)} />}
    </>
  );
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
 * ودجت الآية (1.0.132): أزواج منسّقة — كل آية مع مشهد يناسب معناها
 * (heroDaily: الكعبة مع الإخلاص، الزيتون مع التين والزيتون، البحر
 * مع مرج البحرين…)، تُختار ستة أزواج كل يوم بترتيب جديد، والآية
 * وخلفيتها ومرجعها يتبدلون معًا كشريحة واحدة متزامنة.
 */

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
    // (1.0.134) Load immediately after first paint — idle-callback
    // waiting left the hero/verse cards on a «﴿ … ﴾» placeholder for
    // seconds. The chunk is local; starting now costs no network.
    const raf = window.requestAnimationFrame(() => {
      loadQuranText()
        .then((m) => { if (alive) setMod(m); })
        .catch(() => {});
    });
    return () => { alive = false; window.cancelAnimationFrame(raf); };
  }, []);
  return mod;
}

/**
 * ودجت الآية المتحرك (1.0.132): كل شريحة وحدة واحدة — المشهد
 * والآية ومرجعها داخل عنصر واحد يتلاشى كله معًا، فلا تظهر آية
 * فوق خلفية غيرها ولا يسبق أحدهما الآخر. المشهد ينجرف ببطء
 * (Ken Burns بتحويلات GPU)، والمؤقّت معزول هنا فلا تُعاد رسم
 * الرئيسية كلها، ويتوقف والصفحة مخفية.
 */
const HeroWidget = memo(function HeroWidget() {
  const [, navigate] = useLocation();
  const quran = useQuranText();
  const [heroIndex, setHeroIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const activeLoc = getActiveLocation();

  // أزواج اليوم الستة — آية ومشهدها المناسب، تتجدد كل يوم (1.0.132).
  const dailyPairs = useMemo(() => heroPairsForDate(new Date()), []);
  const heroSlides = useMemo(
    () =>
      dailyPairs.map((pair) => {
        const a = quran?.getAyah(pair.surah, pair.ayah);
        const s = SURAHS.find((x) => x.number === pair.surah);
        return {
          ...pair,
          text: a && quran ? quran.displayAyahText(pair.surah, pair.ayah, a.text) : "",
          surahName: s?.name ?? "",
          dark: HERO_SCENE_DARK[pair.scene],
        };
      }),
    [dailyPairs, quran]
  );
  const activeIndex = heroIndex % heroSlides.length;
  const hero = heroSlides[activeIndex];

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setHeroIndex((i) => (i + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [heroSlides.length]);

  return (
    <div
      className="arch-card mb-3 cursor-pointer select-none text-center"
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
      <div className="greet-gold text-[12px] font-bold relative z-[2]">✦ آية اليوم ✦</div>
      <div className="relative mt-2" style={{ height: 264 }}>
        {heroSlides.map((slide, i) => (
          <div
            key={`${slide.scene}-${slide.surah}-${slide.ayah}`}
            data-hero-slide={i}
            data-hero-scene={slide.scene}
            data-hero-verse={`${slide.surah}:${slide.ayah}`}
            className="absolute inset-0 transition-opacity duration-700 ease-in-out flex flex-col items-center"
            style={{ opacity: i === activeIndex ? 1 : 0, pointerEvents: i === activeIndex ? "auto" : "none" }}
            aria-hidden={i !== activeIndex}
          >
            <div className="arch-scene w-full shrink-0">
              <div className="hero-kenburns absolute inset-0">
                <HeroSceneArt id={slide.scene} uid={`hero${i}-`} />
              </div>
            </div>
            <div
              className="quran-text arch-verse text-center px-2 mt-2 flex-1 flex items-center"
              dir="rtl"
              style={{
                fontSize: slide.text.length > 90 ? "1.02rem" : slide.text.length > 38 ? "1.2rem" : "1.5rem",
                lineHeight: 1.9,
              }}
            >
              {slide.text ? `﴿${slide.text}﴾` : (
                <span className="flex flex-col items-center gap-2 py-2" aria-label="جارٍ تحميل الآية" data-testid="hero-verse-skeleton">
                  <span className="block h-3 w-40 rounded-full bg-current opacity-25 animate-pulse" />
                  <span className="block h-3 w-28 rounded-full bg-current opacity-25 animate-pulse" />
                </span>
              )}
            </div>
            <span className="ref-pill text-[12.5px] shrink-0">
              {slide.surahName ? `سورة ${slide.surahName} · ${toArabicNum(slide.ayah)}` : "…"}
            </span>
          </div>
        ))}
      </div>
      <div className="relative z-[2] mt-2.5 flex items-center justify-center gap-1.5">
        {heroSlides.map((_, i) => (
          <button
            key={i}
            aria-label={`الآية ${i + 1}`}
            onClick={(e) => { e.stopPropagation(); setHeroIndex(i); }}
            className={`h-2 rounded-full transition-[width,background-color] duration-300 ${i === activeIndex ? "w-5 bg-[#c9a227] shadow" : "w-2 bg-[#c9a227]/40"}`}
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
    // (1.0.140) Align to the wall-clock second: precise HH:MM:SS.
    let t: number;
    const tick = () => {
      if (!document.hidden) setNow(new Date());
      t = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    t = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    if (Capacitor.isNativePlatform() && isPrayerReminderEnabled()) {
      isExactAlarmGranted()
        .then((ok) => setExactAlarmDenied(!ok))
        .catch(() => {});
    }
    return () => window.clearTimeout(t);
  }, []);
  const activeLoc = getActiveLocation();
  const nextPrayer = getNextPrayerForCoords(now, activeLoc.lat, activeLoc.lng);
  return (
    <>
      <Link href="/prayer-times">
        <div
          className="prayer-pill px-5 py-2 mb-3 flex items-center justify-between cursor-pointer active:scale-[0.99] transition-transform text-[#f7efdb]"
        >
          <div className="flex items-center gap-2.5 text-white min-w-0">
            <Clock className="w-5 h-5 shrink-0" style={{ color: "#F2CE6B" }} />
            <span className="font-bold text-[15px] truncate">
              القادمة: {PRAYER_NAMES[nextPrayer.key]}
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F2CE6B] text-emerald-950 shrink-0 tabular-nums">
              متبقٍّ <span dir="ltr">{formatCountdownPrecise(nextPrayer.time.getTime() - now.getTime())}</span>
            </span>
          </div>
          <div className="text-[#e8c766] text-xl font-bold tabular-nums shrink-0">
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
    : "";
  const ref = verseSurah ? `${verseSurah.name} ﴿${toArabicNum(verseOfDay.ayah)}﴾` : "";
  const share = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const text = `﴿${verseText}﴾\n[${ref}] — ترتيل ليبيا، رواية قالون عن نافع`;
    await shareText(text, "آية اليوم — ترتيل ليبيا");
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
              {verseText ? `﴿${verseText}﴾` : (
                <span className="flex flex-col items-center gap-2 py-3" aria-label="جارٍ تحميل الآية" data-testid="verse-day-skeleton">
                  <span className="block h-3.5 w-48 rounded-full bg-current opacity-20 animate-pulse" />
                  <span className="block h-3.5 w-32 rounded-full bg-current opacity-20 animate-pulse" />
                </span>
              )}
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

export default function Home({ darkMode, themeMode, onThemeModeChange }: HomeProps) {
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

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "صباح مبارك يا عبد الحميد" : hour < 18 ? "يوم مبارك يا عبد الحميد" : "ليلة مباركة يا عبد الحميد";
  const mushafPct = Math.min(100, Math.round((lastMushafPage / 604) * 100));
  return (
    <div className="min-h-screen ornate-home ornate-frame">
      {/* ترويسة أندلسية مزخرفة (المدمجة E): ثلاث شرطات • الاسم • بحث */}
      <header className="sticky top-0 z-20 ornate-head">
        <div className="ornate-head-pattern">
          <div className="max-w-md mx-auto px-3 pt-1 flex items-center justify-between relative">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-2.5 rounded-full hover:bg-white/10 transition-colors active:scale-95"
              title="كل الأقسام"
              aria-label="فتح قائمة كل الأقسام"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="absolute inset-x-0 flex items-center justify-center pointer-events-none">
              <span className="ornate-logo text-[1.8rem] leading-tight">ترتيل ليبيا</span>
            </div>
            <Link href="/search">
              <button
                className="p-2.5 rounded-full hover:bg-white/10 transition-colors active:scale-95"
                title="البحث في القرآن"
                aria-label="البحث في القرآن"
              >
                <Search className="w-6 h-6" />
              </button>
            </Link>
          </div>
          <div className="text-center text-[11px] text-[#f7efdb]/90 pb-1">
            ✦ {getActiveLocation().label} · {formatHijriDate(new Date())} ✦
          </div>
          <div className="muqarnas" aria-hidden="true">
            {Array.from({ length: 16 }).map((_, i) => <span key={i} />)}
          </div>
        </div>
        <div className="zellij" aria-hidden="true" />
      </header>

      <div className="max-w-md mx-auto px-4 pt-3 pb-5">
        {/* لوحة الأخبار — حبة مزخرفة ولا تُخفى أبدًا */}
        <div className="ornate-announce">
          <AnnouncementBar slim />
        </div>

        <div className="text-center mt-1 mb-2">
          <div className="greet-gold text-[11.5px] font-semibold">{greeting}</div>
          <div className="greet-main text-[19px] font-extrabold leading-snug">سكينة القلب بذكر الله</div>
        </div>

        {/* بطاقة الآية المتحركة (الويدج) */}
        <HeroWidget />

        <NextPrayerStrip />

        {/* شبكة ٣×٣ */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {tiles.map(({ label, icon: Icon, color, href, action }) => {
            const inner = (
              <div className="tile-arch h-[92px] flex flex-col items-center justify-center gap-1.5 px-1 cursor-pointer active:scale-[0.96] transition-transform">
                <span className="tile-medallion"><Icon className="w-6 h-6" strokeWidth={1.9} /></span>
                <span className="text-[12.5px] font-bold greet-main leading-tight text-center">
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

        <div className="ornate-divider mb-3" aria-hidden="true">
          <span className="ln" /><span className="dm" />✦<span className="dm" /><span className="ln" />
        </div>

        {/* وردي اليومي بحلقة تقدّم المصحف */}
        <div className="wird-card px-4 py-3 mb-4 flex items-center gap-3 text-[#f7efdb]">
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
            style={{ background: `conic-gradient(#e8c766 0 ${mushafPct}%, rgb(255 255 255/.18) ${mushafPct}% 100%)` }}
            aria-label={`تقدم المصحف ${mushafPct} بالمئة`}
          >
            <span className="w-[34px] h-[34px] rounded-full bg-[#07402f] border border-[#c9a227] flex items-center justify-center text-[10px] font-bold text-[#e8c766]">
              {toArabicNum(mushafPct)}٪
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-extrabold text-[15px]">وردي اليومي</div>
            <div className="text-[11.5px] text-[#f7efdb]/85">
              {todayDone ? "✓ ورد اليوم مكتمل" : `الصفحة ${toArabicNum(lastMushafPage)} من ٦٠٤`}
            </div>
          </div>
          <Link href={`/reading/${lastMushafPage}`}>
            <button className="wird-btn px-4 py-2 text-[12.5px] active:scale-95 transition-transform">تابع القراءة</button>
          </Link>
        </div>

        {/* آية اليوم */}
        <VerseOfDayCard />

        <div className="text-center text-[11px] greet-gold font-semibold mt-4">✦ برواية قالون عن نافع — القرآن الكريم ✦</div>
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
                  <span>{isKhatmaComplete ? "✦ أتممت الختمة" : "ختمة القرآن الكريم"}</span>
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
                  {streak > 0 && ` · ✦ ${streak} ${streak === 1 ? "يوم" : streak === 2 ? "يومين" : "أيام"}`}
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
                  <div className="px-3.5 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#4755691F", color: "#475569" }}>
                        <SunMoon className="w-5 h-5" />
                      </span>
                      <span className="flex-1 text-[14.5px] font-bold text-foreground">المظهر</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                        {darkMode ? "ليلي الآن" : "نهاري الآن"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 mt-2.5" role="radiogroup" aria-label="المظهر">
                      {([
                        { mode: "auto" as ThemeMode, label: "تلقائي", icon: SunMoon },
                        { mode: "light" as ThemeMode, label: "نهاري", icon: Sun },
                        { mode: "dark" as ThemeMode, label: "ليلي", icon: Moon },
                      ]).map(({ mode, label, icon: Icon }) => (
                        <button
                          key={mode}
                          role="radio"
                          aria-checked={themeMode === mode}
                          onClick={() => onThemeModeChange(mode)}
                          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-[13px] font-bold border transition-colors active:scale-[0.97] ${
                            themeMode === mode
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/50 text-foreground border-border"
                          }`}
                        >
                          <Icon className="w-4 h-4" /> {label}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground mt-2 leading-relaxed">
                      التلقائي: نهاري من الشروق إلى المغرب، وليلي في الليل — حسب موقعك.
                    </div>
                  </div>
                  <div className="flex items-center gap-3 px-3.5 py-2.5 border-t border-border/70">
                    <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#01493E1F", color: "#01493E" }}>
                      <Quote className="w-5 h-5" />
                    </span>
                    <span className="flex-1 text-[14.5px] font-bold text-foreground">حول التطبيق</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                      الإصدار {CURRENT_VERSION_NAME}
                    </span>
                  </div>
                  <UpdateCheckButton />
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
