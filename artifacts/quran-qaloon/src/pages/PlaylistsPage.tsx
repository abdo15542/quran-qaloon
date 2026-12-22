// قوائم التشغيل (1.0.139): تصميم المشغّل الكامل على هيئة الصورة
// المرجعية — شريط علوي (الصلاة القادمة والمدينة • التاريخ الهجري)،
// بطاقة غلاف كبيرة بمشهد مسجد زمردي واسم السورة والقارئ، شريط
// تقدّم، أزرار تشغيل وتقديم/تأخير ١٠ ثوانٍ وسورة سابقة/تالية،
// ثم «قائمة التلاوة»: المصحف كاملاً (١١٤ سورة) قائمة قابلة
// للتشغيل المتواصل بصوت القارئ المختار، مع قلب مفضلة لكل سورة.
// القوائم الجاهزة (جزء عمّ، الصباح، قبل النوم) والقائمة المخصصة
// باقية كما هي وتُختار من الشرائح فوق القائمة.
//
// الصوت بنفس plumbing الموجود: useAudio + blob المحمّل أولاً ثم
// رابط الشبكة، والقارئ المحفوظ quran_reciter. مدد السور من
// SURAH_DURATIONS المشتقة من جداول التوقيت المقاسة.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight, ChevronDown, ChevronUp, Heart, ListMusic, Moon, Music2,
  Pause, Play, Plus, RotateCcw, RotateCw, Search, SkipBack, SkipForward,
  Sun, Trash2, Volume2, VolumeX, X,
} from "lucide-react";
import { SURAHS, RECITERS, buildAudioUrl } from "@/data/surahs";
import { SURAH_DURATIONS } from "@/data/surah-durations";
import { formatHijriDate } from "@/data/hijri";
import {
  getActiveLocation, getNextPrayerForCoords, formatPrayerTime, PRAYER_NAMES,
} from "@/data/prayer-times";
import { useAudio } from "@/hooks/useAudio";
import { useOffline } from "@/context/OfflineContext";

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export const CUSTOM_PLAYLIST_KEY = "quran_playlist_custom_v1";
const FAV_SURAHS_KEY = "quran_fav_surahs_v1";
const LAST_SURAH_KEY = "quran_playlist_last_surah";

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function surahName(n: number): string {
  return SURAHS.find((s) => s.number === n)?.name ?? `سورة ${n}`;
}

function surahAyahs(n: number): number {
  return SURAHS.find((s) => s.number === n)?.numberOfAyahs ?? 0;
}

/** «سورة ١٨ — ٣٠ دقيقة» من المدة المقاسة، أو عدد الآيات إن غابت. */
function surahMeta(reciterId: string, n: number): string {
  const dur = SURAH_DURATIONS[reciterId]?.[n];
  if (dur) {
    const mins = Math.max(1, Math.round(dur / 60));
    const word = mins === 1 ? "دقيقة" : mins === 2 ? "دقيقتان" : mins <= 10 ? "دقائق" : "دقيقة";
    return `سورة ${toArabicNum(n)} — ${toArabicNum(mins)} ${word}`;
  }
  return `سورة ${toArabicNum(n)} — ${toArabicNum(surahAyahs(n))} آية`;
}

function getStoredReciterId(): string {
  try {
    const stored = localStorage.getItem("quran_reciter");
    if (stored && RECITERS.some((r) => r.id === stored)) return stored;
  } catch {
    // storage unavailable
  }
  return "hudhaify-qaloon";
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let n = from; n <= to; n++) out.push(n);
  return out;
}

interface BuiltInPlaylist {
  id: string;
  title: string;
  description: string;
  surahs: number[];
}

const BUILT_IN_PLAYLISTS: BuiltInPlaylist[] = [
  {
    id: "full",
    title: "المصحف كاملاً",
    description: "القرآن كاملاً من الفاتحة إلى الناس، بالترتيب ودون توقف.",
    surahs: range(1, 114),
  },
  {
    id: "amma",
    title: "جزء عمّ",
    description: "الجزء الثلاثون كاملاً — من أول سورة النبأ إلى آخر سورة الناس، بالترتيب.",
    surahs: range(78, 114),
  },
  {
    id: "morning",
    title: "سور الصباح",
    description: "سور تُقرأ في الصباح — تُشغَّل بالترتيب.",
    surahs: [36, 55, 56],
  },
  {
    id: "night",
    title: "سور قبل النوم",
    description: "سور تُقرأ قبل النوم — تُشغَّل بالترتيب.",
    surahs: [67, 32, 112, 113, 114],
  },
];

const CUSTOM_ID = "custom";
const CUSTOM_TITLE = "قائمتي الخاصة";

function loadCustomPlaylist(): number[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PLAYLIST_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<number>();
    const out: number[] = [];
    for (const v of parsed) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 1 && n <= 114 && !seen.has(n)) {
        seen.add(n);
        out.push(n);
      }
    }
    return out;
  } catch {
    return [];
  }
}

function loadFavSurahs(): number[] {
  try {
    const raw = localStorage.getItem(FAV_SURAHS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is number => typeof v === "number" && v >= 1 && v <= 114
    );
  } catch {
    return [];
  }
}

function loadLastSurah(): number {
  try {
    const n = Number(localStorage.getItem(LAST_SURAH_KEY));
    if (Number.isInteger(n) && n >= 1 && n <= 114) return n;
  } catch {
    // storage unavailable
  }
  return 18;
}

interface Session {
  playlistId: string;
  index: number;
}

/** غلاف المشغّل: مسجد زمردي بقبة ومئذنتين وقمر ونجوم (SVG بهوية التطبيق). */
function CoverArt() {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cover-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B6B57" />
          <stop offset="55%" stopColor="#01493E" />
          <stop offset="100%" stopColor="#012E27" />
        </linearGradient>
        <radialGradient id="cover-glow" cx="78%" cy="24%" r="42%">
          <stop offset="0%" stopColor="#F7E7B4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F7E7B4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#cover-sky)" />
      <rect width="400" height="300" fill="url(#cover-glow)" />
      <g fill="#FFF6D8">
        {[[36, 34], [86, 20], [140, 44], [196, 26], [248, 52], [58, 74], [356, 96], [24, 118]].map(
          ([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.9 : 1.3} opacity={0.55 + (i % 4) * 0.12} />
          )
        )}
      </g>
      {/* القمر */}
      <circle cx="312" cy="72" r="34" fill="#F2CE6B" opacity="0.16" />
      <circle cx="312" cy="72" r="25" fill="#F7E7B4" />
      {/* المئذنتان */}
      <g fill="#02332A">
        <path d="M84 300 V150 l7-34 7 34 V300 Z" />
        <rect x="78" y="176" width="26" height="6" rx="3" />
        <rect x="80" y="216" width="22" height="6" rx="3" />
        <path d="M302 300 V150 l7-34 7 34 V300 Z" />
        <rect x="296" y="176" width="26" height="6" rx="3" />
        <rect x="298" y="216" width="22" height="6" rx="3" />
      </g>
      <g fill="#D9A92C">
        <path d="M94.5 100a5.4 5.4 0 1 0 4 8.8 6.5 6.5 0 0 1-4-8.8Z" />
        <path d="M312.5 100a5.4 5.4 0 1 0 4 8.8 6.5 6.5 0 0 1-4-8.8Z" />
      </g>
      {/* القبة */}
      <path d="M118 300 v-58 a82 74 0 0 1 164 0 v58 Z" fill="#034237" />
      <rect x="198.4" y="146" width="3.2" height="26" fill="#D9A92C" />
      <circle cx="200" cy="142" r="6" fill="#F2CE6B" />
      <path d="M200 118 c4 7 4 12 0 17 c-4-5-4-10 0-17Z" fill="#D9A92C" />
      {/* نوافذ مضيئة */}
      <g fill="#F2CE6B" opacity="0.95">
        <path d="M188 300 v-26 a12 15 0 0 1 24 0 v26 Z" />
        <path d="M148 300 v-18 a9 11 0 0 1 18 0 v18 Z" />
        <path d="M234 300 v-18 a9 11 0 0 1 18 0 v18 Z" />
        <circle cx="91" cy="200" r="3" />
        <circle cx="309" cy="200" r="3" />
      </g>
      <rect y="292" width="400" height="8" fill="#01231D" />
    </svg>
  );
}

export default function PlaylistsPage({ darkMode, toggleDarkMode }: Props) {
  const [, navigate] = useLocation();
  const { getCachedBlobUrl } = useOffline();

  const [reciterId] = useState<string>(() => getStoredReciterId());
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];

  const [custom, setCustom] = useState<number[]>(() => loadCustomPlaylist());
  const [favSurahs, setFavSurahs] = useState<number[]>(() => loadFavSurahs());
  const [selectedId, setSelectedId] = useState<string>("full");
  const [lastSurah, setLastSurah] = useState<number>(() => loadLastSurah());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [now, setNow] = useState(() => new Date());

  const [session, setSession] = useState<Session | null>(null);
  const [completedId, setCompletedId] = useState<string | null>(null);
  const autoPlayPendingRef = useRef(false);
  const currentRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 30000);
    return () => window.clearInterval(t);
  }, []);

  const playlists: BuiltInPlaylist[] = useMemo(
    () => [
      ...BUILT_IN_PLAYLISTS,
      { id: CUSTOM_ID, title: CUSTOM_TITLE, description: "قائمتك الخاصة — اختر السور ورتّبها كما تشاء.", surahs: custom },
    ],
    [custom]
  );

  const selectedPlaylist =
    playlists.find((p) => p.id === selectedId) ?? playlists[0];
  const activePlaylist = session
    ? playlists.find((p) => p.id === session.playlistId) ?? null
    : null;
  const activeSurah =
    activePlaylist && session && session.index < activePlaylist.surahs.length
      ? activePlaylist.surahs[session.index]
      : null;

  // سورة الغلاف: المشغّلة الآن، وإلا آخر سورة سمعها، وإلا أول القائمة.
  const coverSurah =
    activeSurah ??
    (selectedPlaylist.surahs.includes(lastSurah)
      ? lastSurah
      : selectedPlaylist.surahs[0] ?? 18);
  const coverIndex = selectedPlaylist.surahs.indexOf(coverSurah);

  const [effectiveAudioUrl, setEffectiveAudioUrl] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const audioFallbackTriedRef = useRef("");

  useEffect(() => {
    if (activeSurah == null) {
      setEffectiveAudioUrl(null);
      setIsOffline(false);
      return;
    }
    const networkUrl = buildAudioUrl(reciter, activeSurah);
    let alive = true;
    audioFallbackTriedRef.current = "";
    getCachedBlobUrl(activeSurah, reciter.id).then((blobUrl) => {
      if (!alive) return;
      if (blobUrl) {
        setEffectiveAudioUrl(blobUrl);
        setIsOffline(true);
      } else {
        setEffectiveAudioUrl(networkUrl);
        setIsOffline(false);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSurah, reciter.id]);

  const handleFinished = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const playlist = playlists.find((p) => p.id === prev.playlistId);
      if (!playlist) return null;
      if (prev.index + 1 < playlist.surahs.length) {
        autoPlayPendingRef.current = true;
        return { playlistId: prev.playlistId, index: prev.index + 1 };
      }
      setCompletedId(prev.playlistId);
      return null;
    });
  }, [playlists]);

  const { state, play, pause, toggle, seek, setVolume, setPlaybackRate } = useAudio(
    effectiveAudioUrl,
    0,
    undefined,
    handleFinished
  );

  useEffect(() => {
    if (!session || !effectiveAudioUrl) return;
    if (!autoPlayPendingRef.current) return;
    if (state.isLoading || state.duration <= 0 || state.isPlaying || state.error) return;
    autoPlayPendingRef.current = false;
    void play();
  }, [session, effectiveAudioUrl, state.isLoading, state.duration, state.isPlaying, state.error, play]);

  useEffect(() => {
    if (!state.error || !isOffline || activeSurah == null) return;
    const key = `${activeSurah}-${reciter.id}`;
    if (audioFallbackTriedRef.current === key) return;
    audioFallbackTriedRef.current = key;
    setEffectiveAudioUrl(buildAudioUrl(reciter, activeSurah));
    setIsOffline(false);
  }, [state.error, isOffline, activeSurah, reciter]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PLAYLIST_KEY, JSON.stringify(custom));
    } catch {
      // storage unavailable
    }
  }, [custom]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_SURAHS_KEY, JSON.stringify(favSurahs));
    } catch {
      // storage unavailable
    }
  }, [favSurahs]);

  // تذكّر آخر سورة + تمرير القائمة إلى السورة المشغّلة.
  useEffect(() => {
    if (activeSurah == null) return;
    setLastSurah(activeSurah);
    try {
      localStorage.setItem(LAST_SURAH_KEY, String(activeSurah));
    } catch {
      // storage unavailable
    }
    currentRowRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeSurah]);

  useEffect(
    () => () => {
      autoPlayPendingRef.current = false;
    },
    []
  );

  const startPlaylist = (playlistId: string, index = 0) => {
    setCompletedId(null);
    setSelectedId(playlistId);
    autoPlayPendingRef.current = true;
    setSession({ playlistId, index });
  };

  const stopAll = () => {
    autoPlayPendingRef.current = false;
    pause();
    setSession(null);
  };

  const jumpTo = (index: number) => {
    if (!session || !activePlaylist) return;
    if (index < 0 || index >= activePlaylist.surahs.length) return;
    autoPlayPendingRef.current = true;
    setSession({ playlistId: session.playlistId, index });
  };

  /** زر التشغيل الكبير: يستأنف، أو يبدأ من سورة الغلاف. */
  const bigToggle = () => {
    if (session) {
      toggle();
      return;
    }
    startPlaylist(selectedPlaylist.id, Math.max(0, coverIndex));
  };

  const toggleFav = (n: number) => {
    setFavSurahs((prev) =>
      prev.includes(n) ? prev.filter((s) => s !== n) : [...prev, n]
    );
  };

  const addToCustom = (n: number) => {
    setCustom((prev) => (prev.includes(n) ? prev : [...prev, n]));
  };

  const removeFromCustom = (n: number) => {
    setCustom((prev) => prev.filter((s) => s !== n));
  };

  const moveCustom = (n: number, dir: -1 | 1) => {
    setCustom((prev) => {
      const idx = prev.indexOf(n);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      copy[idx] = copy[next];
      copy[next] = n;
      return copy;
    });
  };

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim();
    if (!q) return SURAHS;
    const asNum = parseInt(q, 10);
    return SURAHS.filter(
      (s) => s.name.includes(q) || (!isNaN(asNum) && s.number === asNum)
    );
  }, [pickerQuery]);

  const rates = [0.75, 1, 1.25, 1.5];
  const currentRateIndex = rates.indexOf(state.playbackRate);
  const nextRate = rates[(currentRateIndex + 1) % rates.length];
  const duration = session ? state.duration : SURAH_DURATIONS[reciter.id]?.[coverSurah] ?? 0;
  const currentTime = session ? state.currentTime : 0;
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const activeLoc = getActiveLocation();
  const nextPrayer = getNextPrayerForCoords(now, activeLoc.lat, activeLoc.lng);
  const queue = selectedPlaylist.surahs;
  const isCustomSelected = selectedId === CUSTOM_ID;

  return (
    <div className="min-h-screen bg-background" data-testid="playlists-page">
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-6">
        {/* الشريط العلوي: الصلاة القادمة والمدينة • التاريخ الهجري */}
        <div className="flex items-center gap-2">
          <Link href="/">
            <button
              className="p-2.5 rounded-full bg-card border border-border hover:bg-muted transition-colors"
              aria-label="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div
            className="flex-1 flex items-center justify-between gap-2 rounded-full bg-card border border-border px-4 py-2.5 text-[13px]"
            data-testid="playlist-top-pill"
          >
            <span className="font-bold text-foreground whitespace-nowrap">
              {PRAYER_NAMES[nextPrayer.key]}{" "}
              <span className="text-emerald-600 dark:text-emerald-400 tabular-nums" dir="ltr">
                {formatPrayerTime(nextPrayer.time)}
              </span>{" "}
              — {activeLoc.label}
            </span>
            <span className="text-muted-foreground whitespace-nowrap">
              {formatHijriDate(now)}
            </span>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-2.5 rounded-full bg-card border border-border hover:bg-muted transition-colors"
            aria-label="الوضع الليلي"
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>

        {/* بطاقة الغلاف */}
        <div
          className="relative mt-4 rounded-[28px] overflow-hidden border border-[#c9a227]/50 shadow-xl"
          style={{ aspectRatio: "4 / 3.1" }}
          data-testid="playlist-cover"
        >
          <CoverArt />
          <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#01231d]/85 to-transparent" />
          <div className="absolute bottom-0 right-0 p-5 text-right">
            <div className="text-[13px] text-emerald-100/90">تلاوة قالون عن نافع</div>
            <div className="font-arabic text-4xl font-bold text-white leading-snug drop-shadow">
              سورة {surahName(coverSurah)}
            </div>
            <div className="text-sm text-emerald-50/90">
              الشيخ {reciter.name} — رواية قالون
              {session && isOffline ? " • من الملف المحمّل" : ""}
            </div>
          </div>
          {session && state.isPlaying && (
            <span className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-black/35 text-emerald-50 text-xs px-3 py-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              يُشغَّل الآن
            </span>
          )}
        </div>

        {/* شريط التقدّم */}
        <div className="mt-5" dir="ltr">
          <div className="relative">
            <div className="w-full h-1.5 bg-muted rounded-full overflow-visible relative">
              <div
                className="h-full bg-emerald-500 rounded-full transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white shadow border border-emerald-600/40 pointer-events-none"
                style={{ left: `${progress}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              disabled={!session}
              onChange={(e) => seek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
              aria-label="موضع التشغيل"
            />
          </div>
          <div className="flex items-center justify-between mt-2 text-[13px] text-muted-foreground tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {state.error && session && (
          <div className="mt-2 bg-destructive/10 rounded-xl px-3 py-2 text-center text-sm text-destructive">
            تعذّر تحميل الملف الصوتي — تحقق من الاتصال ثم أعد التشغيل
          </div>
        )}

        {/* أزرار التحكم */}
        <div className="mt-2 flex items-center justify-center gap-3" dir="ltr">
          <button
            onClick={() => (session ? jumpTo(session.index + 1) : startPlaylist(selectedPlaylist.id, Math.min(queue.length - 1, Math.max(0, coverIndex) + 1)))}
            disabled={session ? session.index >= (activePlaylist?.surahs.length ?? 1) - 1 : coverIndex >= queue.length - 1}
            className="p-3 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
            title="السورة التالية"
            aria-label="السورة التالية"
          >
            <SkipForward className="w-7 h-7 text-foreground" fill="currentColor" />
          </button>
          <button
            onClick={() => session && seek(Math.max(0, state.currentTime - 10))}
            disabled={!session}
            className="relative p-3 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
            title="تأخير ١٠ ثوانٍ"
            aria-label="تأخير عشر ثوانٍ"
          >
            <RotateCcw className="w-7 h-7 text-foreground" />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold pt-0.5">10</span>
          </button>
          <button
            onClick={bigToggle}
            disabled={!!session && state.isLoading}
            className="w-[76px] h-[76px] rounded-full bg-gradient-to-b from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-[0_10px_28px_rgb(4_120_87/.45)] ring-2 ring-[#c9a227]/70 transition-all active:scale-95 disabled:opacity-60"
            title={state.isPlaying ? "إيقاف مؤقت" : "تشغيل"}
            aria-label={state.isPlaying ? "إيقاف مؤقت" : "تشغيل"}
            data-testid="playlist-big-play"
          >
            {session && state.isLoading ? (
              <span className="w-7 h-7 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
            ) : state.isPlaying ? (
              <Pause className="w-9 h-9" fill="currentColor" />
            ) : (
              <Play className="w-9 h-9 translate-x-[3px]" fill="currentColor" />
            )}
          </button>
          <button
            onClick={() => session && seek(Math.min(state.duration || 0, state.currentTime + 10))}
            disabled={!session}
            className="relative p-3 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
            title="تقديم ١٠ ثوانٍ"
            aria-label="تقديم عشر ثوانٍ"
          >
            <RotateCw className="w-7 h-7 text-foreground" />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold pt-0.5">10</span>
          </button>
          <button
            onClick={() => (session ? jumpTo(session.index - 1) : startPlaylist(selectedPlaylist.id, Math.max(0, coverIndex - 1)))}
            disabled={session ? session.index <= 0 : coverIndex <= 0}
            className="p-3 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
            title="السورة السابقة"
            aria-label="السورة السابقة"
          >
            <SkipBack className="w-7 h-7 text-foreground" fill="currentColor" />
          </button>
        </div>

        {/* الصوت والسرعة وإيقاف القائمة */}
        <div className="mt-1 flex items-center justify-center gap-3">
          <button
            onClick={() => setVolume(state.volume === 0 ? 1 : 0)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
            title={state.volume === 0 ? "تشغيل الصوت" : "كتم الصوت"}
            aria-label="كتم الصوت"
          >
            {state.volume === 0 ? (
              <VolumeX className="w-5 h-5 text-muted-foreground" />
            ) : (
              <Volume2 className="w-5 h-5 text-muted-foreground" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={state.volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-20 h-1 accent-emerald-600 cursor-pointer"
            aria-label="مستوى الصوت"
          />
          <button
            onClick={() => setPlaybackRate(nextRate)}
            className="px-2.5 py-1 rounded-lg bg-muted hover:bg-muted/80 text-xs text-muted-foreground transition-colors min-w-[44px] text-center tabular-nums"
            title="سرعة التشغيل"
          >
            {state.playbackRate}x
          </button>
          {session && (
            <button
              onClick={stopAll}
              className="px-3 py-1.5 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors text-sm"
              data-testid="playlist-stop"
            >
              إيقاف القائمة
            </button>
          )}
        </div>

        {completedId && !session && (
          <div className="mt-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-2">
            <span className="text-sm text-emerald-800 dark:text-emerald-300 flex-1">
              تبارك الله! أتممت قائمة «{playlists.find((p) => p.id === completedId)?.title ?? ""}» كاملة ✦
            </span>
            <button
              onClick={() => setCompletedId(null)}
              className="p-1 rounded-full hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* عنوان القائمة + كل القرّاء */}
        <div className="mt-6 flex items-center justify-between">
          <h2 className="font-arabic text-[22px] font-bold text-foreground">قائمة التلاوة</h2>
          <button
            onClick={() => navigate("/reciters")}
            className="text-[15px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            data-testid="playlist-all-reciters"
          >
            كل القرّاء
          </button>
        </div>

        {/* شرائح اختيار القائمة */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 -mx-4 px-4" data-testid="playlist-chips">
          {playlists.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedId(p.id)}
              className={`shrink-0 flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold border transition-colors ${
                selectedId === p.id
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-card text-foreground border-border hover:bg-muted"
              }`}
              data-testid={`playlist-chip-${p.id}`}
            >
              <ListMusic className="w-4 h-4" />
              {p.title}
              <span className={selectedId === p.id ? "text-emerald-100/80" : "text-muted-foreground"}>
                {toArabicNum(p.surahs.length)}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
          {selectedPlaylist.description} بصوت {reciter.name} برواية قالون عن نافع — عند انتهاء سورة تبدأ التي بعدها تلقائياً.
        </p>

        {/* صفوف القائمة */}
        <div className="mt-3 space-y-1" data-testid="playlist-queue">
          {queue.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              قائمتك فارغة — أضف سوراً من منتقي السور بالأسفل.
            </p>
          )}
          {queue.map((n, idx) => {
            const isCurrent =
              session?.playlistId === selectedId && session?.index === idx;
            const isFav = favSurahs.includes(n);
            return (
              <div
                key={`${selectedId}-${n}-${idx}`}
                ref={isCurrent ? currentRowRef : undefined}
                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${
                  isCurrent
                    ? "bg-emerald-700/[0.14] dark:bg-emerald-500/[0.16] ring-1 ring-emerald-600/40"
                    : "hover:bg-muted/60"
                }`}
                data-testid={`playlist-row-${n}`}
              >
                <button
                  onClick={() =>
                    isCurrent ? toggle() : startPlaylist(selectedId, idx)
                  }
                  className={`shrink-0 w-12 h-12 rounded-[14px] flex items-center justify-center transition-all active:scale-90 ${
                    isCurrent
                      ? "bg-emerald-600 text-white shadow"
                      : "bg-muted text-emerald-600 dark:text-emerald-400"
                  }`}
                  title={isCurrent && state.isPlaying ? "إيقاف مؤقت" : `تشغيل سورة ${surahName(n)}`}
                  aria-label={`تشغيل سورة ${surahName(n)}`}
                >
                  {isCurrent && state.isPlaying ? (
                    <Pause className="w-5 h-5" fill="currentColor" />
                  ) : isCurrent ? (
                    <Play className="w-5 h-5 translate-x-[2px]" fill="currentColor" />
                  ) : (
                    <Music2 className="w-5 h-5" />
                  )}
                </button>
                <button
                  onClick={() =>
                    isCurrent ? toggle() : startPlaylist(selectedId, idx)
                  }
                  className="flex-1 min-w-0 text-right"
                >
                  <span
                    className={`block font-arabic text-[19px] leading-snug truncate ${
                      isCurrent ? "text-emerald-800 dark:text-emerald-200 font-bold" : "text-foreground"
                    }`}
                  >
                    سورة {surahName(n)}
                  </span>
                  <span className="block text-[13px] text-muted-foreground">
                    {surahMeta(reciter.id, n)}
                  </span>
                </button>
                {isCustomSelected && (
                  <span className="flex items-center shrink-0">
                    <button
                      onClick={() => moveCustom(n, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-full hover:bg-muted disabled:opacity-30"
                      aria-label={`تقديم سورة ${surahName(n)}`}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveCustom(n, 1)}
                      disabled={idx === queue.length - 1}
                      className="p-1.5 rounded-full hover:bg-muted disabled:opacity-30"
                      aria-label={`تأخير سورة ${surahName(n)}`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeFromCustom(n)}
                      className="p-1.5 rounded-full hover:bg-muted text-destructive"
                      aria-label={`حذف سورة ${surahName(n)} من القائمة`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </span>
                )}
                <button
                  onClick={() => toggleFav(n)}
                  className="shrink-0 p-2.5 rounded-full hover:bg-muted transition-colors"
                  title={isFav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
                  aria-label={isFav ? `إزالة سورة ${surahName(n)} من المفضلة` : `إضافة سورة ${surahName(n)} إلى المفضلة`}
                  data-testid={`playlist-fav-${n}`}
                >
                  <Heart
                    className={`w-6 h-6 transition-colors ${
                      isFav ? "text-amber-500" : "text-muted-foreground/70"
                    }`}
                    fill={isFav ? "currentColor" : "none"}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* محرّر القائمة المخصصة */}
        {isCustomSelected && (
          <div className="mt-4">
            {!pickerOpen ? (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setPickerOpen(true)}
                  className="flex items-center gap-1.5 text-sm text-primary border border-border rounded-full px-4 py-2 hover:bg-muted transition-colors"
                  data-testid="playlist-custom-add-open"
                >
                  <Plus className="w-4 h-4" />
                  إضافة سورة إلى قائمتي
                </button>
                {custom.length > 0 && (
                  <button
                    onClick={() => setCustom([])}
                    className="flex items-center gap-1.5 text-sm text-destructive border border-border rounded-full px-4 py-2 hover:bg-muted transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    مسح القائمة
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-muted/40 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex-1 flex items-center gap-2 bg-background border border-border rounded-xl px-3 py-2">
                    <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <input
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="ابحث باسم السورة أو رقمها…"
                      className="flex-1 bg-transparent outline-none text-sm font-arabic min-w-0"
                      data-testid="playlist-custom-search"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setPickerOpen(false);
                      setPickerQuery("");
                    }}
                    className="px-3 py-2 rounded-xl text-sm text-muted-foreground hover:bg-background transition-colors"
                  >
                    تم
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {pickerResults.length === 0 && (
                    <p className="text-sm text-muted-foreground py-2 text-center">
                      لا توجد سورة بهذا الاسم أو الرقم
                    </p>
                  )}
                  {pickerResults.map((s) => {
                    const added = custom.includes(s.number);
                    return (
                      <button
                        key={s.number}
                        onClick={() => addToCustom(s.number)}
                        disabled={added}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-right hover:bg-background transition-colors disabled:opacity-50"
                        data-testid={`playlist-custom-add-${s.number}`}
                      >
                        <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-arabic flex-shrink-0">
                          {toArabicNum(s.number)}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-arabic text-sm text-foreground">
                            سورة {s.name}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {surahMeta(reciter.id, s.number)}
                          </span>
                        </span>
                        {added ? (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">مضافة ✓</span>
                        ) : (
                          <Plus className="w-4 h-4 text-primary flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-[13px] text-muted-foreground leading-relaxed">
          جميع التلاوات برواية قالون عن نافع. إن كانت سورة محمّلة في جهازك تُشغَّل من الملف
          المحمّل دون إنترنت، وإلا يُبثّ صوتها من تسجيلات السور الكاملة. قائمتك الخاصة
          وسورك المفضلة محفوظة في جهازك.
        </p>
        <div className="h-6" />
      </div>
    </div>
  );
}
