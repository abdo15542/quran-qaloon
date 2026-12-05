// قوائم التشغيل الصوتية (1.0.122): تشغيل متواصل لعدة سور بالترتيب.
//
// التشغيل يعيد استخدام plumbing الصوت الموجود — لا مشغّل جديد ولا
// جلب صوت جديد:
//   * `useAudio` (src/hooks/useAudio.ts) — نفس الخطاف الذي يستخدمه
//     AudioPlayer في SurahPlayer — عنصر صوت واحد لكل سورة، و`onFinished`
//     يُستدعى عند انتهاء السورة (حدث ended) فينتقل للسورة التالية.
//     لم نستخدم مكوّن AudioPlayer نفسه لأنه بلا autoplay ولا واجهة
//     للتحكم البرمجي (زر التشغيل فيه يدوي فقط)، فالتقدّم التلقائي
//     يحتاج استدعاء `play()` مباشرة من الخطاف.
//   * الصوت يُحلّ عبر `useOffline().getCachedBlobUrl` أولاً (ملف
//     محمّل مسبقاً) ثم رابط الشبكة، تماماً كما في SurahPlayer —
//     فإن فشل الـ blob يُعاد المحاولة مرة واحدة برابط الشبكة.
//   * القارئ هو القارئ المحفوظ (`quran_reciter`، الافتراضي الحذيفي
//     قالون) — نفس منطق SurahPlayer.getStoredReciterId — ولا يوجد
//     منتقٍ قارئ جديد هنا.
//   * كل أسماء السور وأرقامها وعدد آياتها من SURAHS — لا اسم سورة
//     مكتوب يدوياً. النص دون إنترنت، والصوت وحده يحتاج إنترنت ما لم
//     تكن السورة محمّلة. برواية قالون عن نافع، دون ذكاء اصطناعي.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight, BookOpen, ChevronDown, ChevronUp, ListMusic, Moon,
  Pause, Play, Plus, Search, SkipBack, SkipForward, Square, Sun,
  Trash2, Volume2, VolumeX, X,
} from "lucide-react";
import { SURAHS, RECITERS, buildAudioUrl } from "@/data/surahs";
import { useAudio } from "@/hooks/useAudio";
import { useOffline } from "@/context/OfflineContext";

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

/** مفتاح القائمة المخصصة في localStorage. */
export const CUSTOM_PLAYLIST_KEY = "quran_playlist_custom_v1";

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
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

function totalAyahs(surahs: number[]): number {
  return surahs.reduce((sum, n) => sum + surahAyahs(n), 0);
}

/** القارئ المحفوظ — نفس منطق SurahPlayer.getStoredReciterId. */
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

interface Session {
  playlistId: string;
  index: number;
}

export default function PlaylistsPage({ darkMode, toggleDarkMode }: Props) {
  const [, navigate] = useLocation();
  const { getCachedBlobUrl } = useOffline();

  const [reciterId] = useState<string>(() => getStoredReciterId());
  const reciter = RECITERS.find((r) => r.id === reciterId) ?? RECITERS[0];

  const [custom, setCustom] = useState<number[]>(() => loadCustomPlaylist());
  const [expanded, setExpanded] = useState<string | null>("amma");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");

  // الجلسة النشطة: القائمة والموضع فيها. null = لا شيء يُشغَّل.
  const [session, setSession] = useState<Session | null>(null);
  // قائمة أُتممت للتو (لافتة «أتممت القائمة») — تُمسح عند بدء تشغيل جديد.
  const [completedId, setCompletedId] = useState<string | null>(null);
  // الصوت يُشغَّل تلقائياً فقط عندما يكون هذا العلم مرفوعاً: يُرفع
  // عند ضغطة «تشغيل» وعند الانتقال التلقائي لسورة تالية، ويُنزَّل
  // بعد أول play() ناجح — حتى لا يعيد التشغيل بعد إيقاف يدوي.
  const autoPlayPendingRef = useRef(false);

  // سور القائمة المخصصة + القوائم الجاهزة، بالاسم.
  const playlists: BuiltInPlaylist[] = useMemo(
    () => [
      ...BUILT_IN_PLAYLISTS,
      { id: CUSTOM_ID, title: CUSTOM_TITLE, description: "قائمتك الخاصة — اختر السور ورتّبها كما تشاء.", surahs: custom },
    ],
    [custom]
  );

  const activePlaylist = session
    ? playlists.find((p) => p.id === session.playlistId) ?? null
    : null;
  const activeSurah =
    activePlaylist && session && session.index < activePlaylist.surahs.length
      ? activePlaylist.surahs[session.index]
      : null;

  // الصوت الفعّال: blob المحمّل أولاً، ثم رابط الشبكة — كما في SurahPlayer.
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

  // انتهاء سورة: تقدّم للسورة التالية في القائمة، أو إنهاء القائمة.
  // useAudio يحفظ أحدث onFinished في ref، فالإغلاق هنا طازج دائماً.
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

  // التشغيل التلقائي للسورة التالية: عندما يجهز الملف الجديد
  // (metadata محمّلة ومدة معروفة) والعلم مرفوع، نادِ play().
  useEffect(() => {
    if (!session || !effectiveAudioUrl) return;
    if (!autoPlayPendingRef.current) return;
    if (state.isLoading || state.duration <= 0 || state.isPlaying || state.error) return;
    autoPlayPendingRef.current = false;
    void play();
  }, [session, effectiveAudioUrl, state.isLoading, state.duration, state.isPlaying, state.error, play]);

  // فشل الـ blob المحمّل: محاولة واحدة برابط الشبكة، كما في SurahPlayer.
  useEffect(() => {
    if (!state.error || !isOffline || activeSurah == null) return;
    const key = `${activeSurah}-${reciter.id}`;
    if (audioFallbackTriedRef.current === key) return;
    audioFallbackTriedRef.current = key;
    setEffectiveAudioUrl(buildAudioUrl(reciter, activeSurah));
    setIsOffline(false);
  }, [state.error, isOffline, activeSurah, reciter]);

  // حفظ القائمة المخصصة عند كل تغيير.
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PLAYLIST_KEY, JSON.stringify(custom));
    } catch {
      // storage unavailable
    }
  }, [custom]);

  // إيقاف الجلسة عند مغادرة الصفحة.
  useEffect(
    () => () => {
      autoPlayPendingRef.current = false;
    },
    []
  );

  const startPlaylist = (playlistId: string, index = 0) => {
    setCompletedId(null);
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
  const progress = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;

  return (
    <div className="min-h-screen bg-background" data-testid="playlists-page">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/">
              <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <ListMusic className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg text-primary">قوائم التشغيل الصوتية</span>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          اختر قائمة واضغط تشغيل — تُشغَّل سورها بالترتيب دون توقف، بصوت {reciter.name} برواية قالون عن نافع.
          النص محفوظ في التطبيق ويعمل دون إنترنت، أما الصوت فيُبثّ من تسجيلات السور الكاملة (أو من الملفات المحمّلة إن وُجدت).
        </p>

        {/* شريط «يُشغَّل الآن» */}
        {session && activePlaylist && activeSurah != null && (
          <div className="bg-card border border-primary/40 rounded-3xl p-4 mb-5 shadow-lg" data-testid="playlist-now-playing">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
              <span className="text-xs text-muted-foreground">
                يُشغَّل الآن من قائمة «{activePlaylist.title}» — السورة {toArabicNum(session.index + 1)} من {toArabicNum(activePlaylist.surahs.length)}
                {isOffline ? " • من الملف المحمّل" : ""}
              </span>
            </div>
            <div className="font-arabic text-2xl text-primary text-center mb-1">
              سورة {surahName(activeSurah)}
            </div>
            <div className="text-xs text-muted-foreground text-center mb-3">
              بصوت {reciter.name} • {toArabicNum(surahAyahs(activeSurah))} آية
            </div>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-muted-foreground w-10 text-center tabular-nums">
                {formatTime(state.currentTime)}
              </span>
              <div className="flex-1 relative">
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-100" style={{ width: `${progress}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={state.duration || 100}
                  value={state.currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="موضع التشغيل"
                />
              </div>
              <span className="text-xs text-muted-foreground w-10 text-center tabular-nums">
                {formatTime(state.duration)}
              </span>
            </div>

            {state.error && (
              <div className="mb-3 bg-destructive/10 rounded-xl px-3 py-2 text-center text-sm text-destructive">
                تعذّر تحميل الملف الصوتي — تحقق من الاتصال ثم أعد التشغيل
              </div>
            )}

            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => jumpTo(session.index - 1)}
                disabled={session.index <= 0}
                className="p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
                title="السورة السابقة في القائمة"
              >
                <SkipForward className="w-5 h-5 text-foreground" />
              </button>
              <button
                onClick={toggle}
                disabled={state.isLoading}
                className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-all hover:bg-primary/90 disabled:opacity-50"
                title={state.isPlaying ? "إيقاف مؤقت" : "تشغيل"}
                data-testid="playlist-pause-resume"
              >
                {state.isLoading ? (
                  <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : state.isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 mr-[-2px]" />
                )}
              </button>
              <button
                onClick={() => jumpTo(session.index + 1)}
                disabled={session.index >= activePlaylist.surahs.length - 1}
                className="p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
                title="السورة التالية في القائمة"
              >
                <SkipBack className="w-5 h-5 text-foreground" />
              </button>
              <button
                onClick={stopAll}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors text-sm"
                title="إيقاف القائمة"
                data-testid="playlist-stop"
              >
                <Square className="w-4 h-4" />
                إيقاف
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 mt-3">
              <button
                onClick={() => setVolume(state.volume === 0 ? 1 : 0)}
                className="p-1.5 rounded-full hover:bg-muted transition-colors"
                title={state.volume === 0 ? "تشغيل الصوت" : "كتم الصوت"}
              >
                {state.volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <Volume2 className="w-4 h-4 text-muted-foreground" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-16 h-1 accent-primary cursor-pointer"
                aria-label="مستوى الصوت"
              />
              <button
                onClick={() => setPlaybackRate(nextRate)}
                className="px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 text-xs text-muted-foreground transition-colors min-w-[40px] text-center"
                title="سرعة التشغيل"
              >
                {state.playbackRate}x
              </button>
            </div>
          </div>
        )}

        {completedId && !session && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 p-3 mb-4 flex items-center gap-2">
            <span className="text-sm text-emerald-800 dark:text-emerald-300 flex-1">
              تبارك الله! أتممت قائمة «{playlists.find((p) => p.id === completedId)?.title ?? ""}» كاملة ✨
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

        {/* القوائم الجاهزة + المخصصة */}
        <div className="space-y-3">
          {playlists.map((playlist) => {
            const isActive = session?.playlistId === playlist.id;
            const open = expanded === playlist.id;
            const isCustom = playlist.id === CUSTOM_ID;
            return (
              <div
                key={playlist.id}
                className={`card-modern overflow-hidden ${isActive ? "ring-1 ring-primary" : ""}`}
                data-testid={`playlist-card-${playlist.id}`}
              >
                <div className="p-4 flex items-start gap-3">
                  <span className="shrink-0 w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <ListMusic className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-lg text-foreground">{playlist.title}</span>
                    <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">
                      {playlist.description}
                    </span>
                    <span className="block text-xs text-muted-foreground mt-1">
                      {toArabicNum(playlist.surahs.length)} {playlist.surahs.length === 1 ? "سورة" : "سور"} •{" "}
                      {toArabicNum(totalAyahs(playlist.surahs))} آية
                    </span>
                  </span>
                  <span className="flex flex-col items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() =>
                        isActive ? stopAll() : startPlaylist(playlist.id, 0)
                      }
                      disabled={!isActive && playlist.surahs.length === 0}
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-90 disabled:opacity-30 ${
                        isActive
                          ? "bg-destructive text-white"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                      title={isActive ? "إيقاف القائمة" : `تشغيل قائمة ${playlist.title}`}
                      data-testid={`playlist-play-${playlist.id}`}
                    >
                      {isActive ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5 mr-[-2px]" />}
                    </button>
                    <button
                      onClick={() => setExpanded(open ? null : playlist.id)}
                      className="p-1 rounded-full hover:bg-muted transition-colors"
                      aria-expanded={open}
                      aria-label={open ? "طي السور" : "عرض السور"}
                    >
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                  </span>
                </div>

                {open && (
                  <div className="px-4 pb-4 pt-1 border-t border-border">
                    {playlist.surahs.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-2">
                        قائمتك فارغة — أضف سوراً من منتقي السور بالأسفل.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 pt-3">
                        {playlist.surahs.map((n, idx) => {
                          const isCurrent = isActive && session?.index === idx;
                          return (
                            <span
                              key={`${playlist.id}-${n}-${idx}`}
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-arabic ${
                                isCurrent
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-muted/60 border-border text-foreground"
                              }`}
                            >
                              <button
                                onClick={() => navigate(`/surah/${n}`)}
                                className="hover:underline"
                                title={`افتح سورة ${surahName(n)}`}
                              >
                                {toArabicNum(n)} — سورة {surahName(n)}
                              </button>
                              {isCustom && (
                                <span className="inline-flex items-center">
                                  <button
                                    onClick={() => moveCustom(n, -1)}
                                    disabled={idx === 0}
                                    className="p-0.5 rounded hover:bg-background disabled:opacity-30"
                                    title="تقديم"
                                    aria-label={`تقديم سورة ${surahName(n)}`}
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => moveCustom(n, 1)}
                                    disabled={idx === playlist.surahs.length - 1}
                                    className="p-0.5 rounded hover:bg-background disabled:opacity-30"
                                    title="تأخير"
                                    aria-label={`تأخير سورة ${surahName(n)}`}
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => removeFromCustom(n)}
                                    className="p-0.5 rounded hover:bg-background text-destructive"
                                    title="حذف من القائمة"
                                    aria-label={`حذف سورة ${surahName(n)} من القائمة`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {isCustom && (
                      <div className="mt-3">
                        {!pickerOpen ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => setPickerOpen(true)}
                              className="flex items-center gap-1.5 text-sm text-primary border border-border rounded-full px-3 py-1.5 hover:bg-muted transition-colors"
                              data-testid="playlist-custom-add-open"
                            >
                              <Plus className="w-4 h-4" />
                              إضافة سورة إلى قائمتي
                            </button>
                            {custom.length > 0 && (
                              <button
                                onClick={() => setCustom([])}
                                className="flex items-center gap-1.5 text-sm text-destructive border border-border rounded-full px-3 py-1.5 hover:bg-muted transition-colors"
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
                                        {toArabicNum(s.numberOfAyahs)} آية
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
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            التشغيل متواصل: عند انتهاء سورة تبدأ التي بعدها تلقائياً حتى تنتهي القائمة.
            القائمة المخصصة محفوظة في جهازك وتعود كما تركتها عند فتح التطبيق من جديد.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">
            جميع التلاوات برواية قالون عن نافع. إن كانت سورة محمّلة في جهازك تُشغَّل من الملف المحمّل دون إنترنت،
            وإلا يُبثّ صوتها من تسجيلات السور الكاملة.
          </p>
          <button
            onClick={() => navigate("/surah/112")}
            className="mt-3 flex items-center gap-1 text-sm text-primary hover:underline"
          >
            <BookOpen className="w-4 h-4" />
            فتح المصحف
          </button>
        </div>

        <div className="h-8" />
      </div>
    </div>
  );
}
