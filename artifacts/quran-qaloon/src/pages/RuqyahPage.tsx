import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, Minus, Plus, Play, Pause, Square,
  BookOpen, HandHeart, Headphones,
} from "lucide-react";
import { getAyah, displayAyahText, splitAyahBasmala, BASMALA } from "@/data/quran-text";
import { SURAHS, getAudioUrl } from "@/data/surahs";
import { HISN_CHAPTERS, HISN_DUAS } from "@/data/duas";

interface RuqyahPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

/** آيات الرقية — كل مجموعة سورة ونطاق آيات، والنص يُسحب من المصحف المضمّن. */
const RUQYAH_GROUPS: { surah: number; from: number; to: number; title: string }[] = [
  { surah: 1, from: 1, to: 7, title: "سورة الفاتحة" },
  { surah: 2, from: 255, to: 255, title: "آية الكرسي" },
  { surah: 2, from: 285, to: 286, title: "خواتيم سورة البقرة" },
  { surah: 112, from: 1, to: 4, title: "سورة الإخلاص" },
  { surah: 113, from: 1, to: 5, title: "سورة الفلق" },
  { surah: 114, from: 1, to: 6, title: "سورة الناس" },
];

/** السور التي تُستمع لها (سورة واحدة لكل مجموعة استماع). */
const LISTEN_SURAHS = [1, 2, 112, 113, 114];

/** أبواب حصن المسلم المتعلقة بالرقية والشفاء والعين — أدعية موجودة فعلاً في البيانات. */
const RUQYAH_HISN_CHAPTERS = [49, 124, 125, 128];

type PlayKey = `surah:${number}`;

export default function RuqyahPage({ darkMode, toggleDarkMode }: RuqyahPageProps) {
  const [fontSize, setFontSize] = useState<number>(() => {
    const stored = localStorage.getItem("ruqyah_font_size");
    return stored ? Number(stored) : 20;
  });

  // ---- audio: one persistent Audio element, same pattern as DuasPage ----
  const [playing, setPlaying] = useState<PlayKey | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioState, setAudioState] = useState({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    error: null as string | null,
  });

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    const onTime = () => setAudioState((s) => ({ ...s, currentTime: audio.currentTime }));
    const onMeta = () => setAudioState((s) => ({ ...s, duration: audio.duration || 0 }));
    const onPlay = () => setAudioState((s) => ({ ...s, isPlaying: true, error: null }));
    const onPause = () => setAudioState((s) => ({ ...s, isPlaying: false }));
    const onError = () =>
      setAudioState((s) => ({ ...s, isPlaying: false, error: "تعذّر تحميل الملف الصوتي" }));
    const onEnded = () => {
      setAudioState((s) => ({ ...s, isPlaying: false, currentTime: 0 }));
      setPlaying(null);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playing) return;
    const surahNumber = Number(playing.slice(6));
    audio.src = getAudioUrl(surahNumber);
    audio.currentTime = 0;
    setAudioState((s) => ({ ...s, currentTime: 0, duration: 0, error: null }));
    audio.play().catch(() => {
      setAudioState((s) => ({ ...s, error: "تعذّر تشغيل الصوت، جرّب إعادة المحاولة" }));
    });
  }, [playing]);

  const stopPlaying = () => {
    audioRef.current?.pause();
    setPlaying(null);
  };

  const togglePlay = (surahNumber: number) => {
    const key = `surah:${surahNumber}` as PlayKey;
    if (playing === key) {
      const audio = audioRef.current;
      if (!audio) return;
      if (audioState.isPlaying) audio.pause();
      else audio.play().catch(() => {});
      return;
    }
    setPlaying(key);
  };

  const setFontSizePersist = (v: number) => {
    setFontSize(v);
    try {
      localStorage.setItem("ruqyah_font_size", String(v));
    } catch {
      // storage unavailable
    }
  };

  const fmtTime = (s: number) => {
    if (!isFinite(s) || s <= 0) return "٠:٠٠";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${toArabicNum(m)}:${sec < 10 ? "٠" : ""}${toArabicNum(sec)}`;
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
              <HandHeart className="w-5 h-5" /> الرقية الشرعية
            </div>
          </div>
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5 bg-muted rounded-lg px-1">
              <button
                onClick={() => setFontSizePersist(Math.max(fontSize - 2, 14))}
                disabled={fontSize <= 14}
                className="p-1 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground disabled:opacity-30"
                title="تصغير الخط"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-xs text-muted-foreground w-5 text-center tabular-nums">{fontSize}</span>
              <button
                onClick={() => setFontSizePersist(Math.min(fontSize + 2, 36))}
                disabled={fontSize >= 36}
                className="p-1 rounded hover:bg-background transition-colors text-muted-foreground hover:text-foreground disabled:opacity-30"
                title="تكبير الخط"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* Intro */}
        <div className="bg-card border border-border rounded-3xl p-4 mb-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            الرقية الشرعية هي قراءة آيات من القرآن الكريم وأدعية مأثورة على النفس أو على المريض،
            طلباً للشفاء والعافية والحماية بإذن الله، مع اليقين أن الشفاء من الله وحده.
            اقرأ بخشوع وتدبّر، وكرّر ما شئت، ويمكنك الاستماع إلى السور كاملة من الأسفل.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            النصوص القرآنية محفوظة في التطبيق وتعمل دون إنترنت — برواية قالون عن نافع.
          </p>
        </div>

        {/* (1) آيات الرقية من القرآن */}
        <h2 className="font-arabic text-lg font-bold mb-3 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" /> آيات الرقية من القرآن
        </h2>
        <div className="space-y-3 mb-8">
          {RUQYAH_GROUPS.map((group) => {
            const surah = SURAHS[group.surah - 1];
            const ayahs: { n: number; text: string }[] = [];
            for (let n = group.from; n <= group.to; n++) {
              const a = getAyah(group.surah, n);
              if (a) ayahs.push({ n, text: displayAyahText(group.surah, n, a.text) });
            }
            if (ayahs.length === 0 || !surah) return null;
            // البسملة تُعرض مرة واحدة أعلى المجموعة إن كانت بادئةً لأول آية فيها
            const firstRaw = getAyah(group.surah, group.from);
            const showBasmala =
              firstRaw !== null &&
              splitAyahBasmala(group.surah, group.from, firstRaw.text).basmala;
            return (
              <div key={`${group.surah}:${group.from}-${group.to}`} className="bg-card border border-border rounded-3xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-arabic text-base font-bold">{group.title}</div>
                  <div className="text-xs text-muted-foreground">
                    سورة {surah.name} · {toArabicNum(group.from)}
                    {group.to !== group.from ? `–${toArabicNum(group.to)}` : ""}
                  </div>
                </div>
                {showBasmala && (
                  <div className="quran-text text-center leading-loose mb-2" style={{ fontSize: `${fontSize}px` }} dir="rtl">
                    {BASMALA}
                  </div>
                )}
                <div className="quran-text text-right leading-loose" style={{ fontSize: `${fontSize}px` }} dir="rtl">
                  {ayahs.map((a) => (
                    <span key={a.n}>
                      {a.text}{" "}
                      <span className="text-primary">﴿{toArabicNum(a.n)}﴾</span>{" "}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* (2) أدعية الرقية */}
        <h2 className="font-arabic text-lg font-bold mb-3 flex items-center gap-2">
          <HandHeart className="w-5 h-5 text-primary" /> أدعية الرقية
        </h2>
        <div className="space-y-3 mb-8">
          {RUQYAH_HISN_CHAPTERS.map((chN) => {
            const ch = HISN_CHAPTERS[chN - 1];
            const duas = HISN_DUAS.filter((d) => d.ch === chN);
            if (!ch || duas.length === 0) return null;
            return (
              <div key={chN} className="bg-card border border-border rounded-3xl p-4">
                <div className="font-arabic text-base font-bold mb-3">
                  {ch.titleAr}
                </div>
                <div className="space-y-4">
                  {duas.map((d) => (
                    <div key={d.id}>
                      <div
                        className="quran-text text-right leading-loose whitespace-pre-line"
                        style={{ fontSize: `${fontSize}px` }}
                        dir="rtl"
                      >
                        {d.arabic}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-muted-foreground mt-3 text-right border-t border-border pt-2">
                  📖 حصن المسلم — باب {toArabicNum(ch.n)}: {ch.titleAr}
                </div>
              </div>
            );
          })}
        </div>

        {/* (3) الاستماع */}
        <h2 className="font-arabic text-lg font-bold mb-3 flex items-center gap-2">
          <Headphones className="w-5 h-5 text-primary" /> الاستماع
        </h2>
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 mb-4 text-sm text-amber-800 dark:text-amber-300">
          🔊 الاستماع يحتاج إنترنت — تُبثّ السور كاملة برواية قالون عن نافع (القارئ علي الحذيفي).
        </div>
        {audioState.error && playing && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-3 mb-4 text-sm text-red-700 dark:text-red-300">
            {audioState.error}
          </div>
        )}
        <div className="space-y-2">
          {LISTEN_SURAHS.map((surahNumber) => {
            const surah = SURAHS[surahNumber - 1];
            if (!surah) return null;
            const key = `surah:${surahNumber}` as PlayKey;
            const isCurrent = playing === key;
            const isPlaying = isCurrent && audioState.isPlaying;
            const pct =
              isCurrent && audioState.duration > 0
                ? Math.round((audioState.currentTime / audioState.duration) * 100)
                : 0;
            return (
              <div
                key={surahNumber}
                className={`bg-card border rounded-2xl overflow-hidden ${
                  isCurrent ? "border-primary ring-1 ring-primary" : "border-border"
                }`}
              >
                <div className="flex items-center gap-3 p-3">
                  <span className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {toArabicNum(surah.number)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-[15px]">سورة {surah.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {toArabicNum(surah.numberOfAyahs)} آيات
                      {isCurrent && audioState.duration > 0 && (
                        <span className="tabular-nums"> · {fmtTime(audioState.currentTime)} / {fmtTime(audioState.duration)}</span>
                      )}
                    </span>
                  </span>
                  <button
                    data-testid={`ruqyah-play-${surahNumber}`}
                    onClick={() => togglePlay(surahNumber)}
                    className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
                      isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                    }`}
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  </button>
                  {isCurrent && (
                    <button
                      data-testid="ruqyah-stop"
                      onClick={stopPlaying}
                      className="w-9 h-9 rounded-full bg-muted text-muted-foreground flex items-center justify-center flex-shrink-0"
                      title="إيقاف"
                    >
                      <Square className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {isCurrent && audioState.duration > 0 && (
                  <div className="h-1 bg-muted">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="h-8" />
      </div>
    </div>
  );
}
