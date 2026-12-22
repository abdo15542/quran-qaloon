import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, RotateCcw, RefreshCw, Timer } from "lucide-react";
import { useAudio } from "@/hooks/useAudio";

interface AudioPlayerProps {
  surahNumber: number;
  surahName: string;
  reciterName: string;
  audioUrl: string;
  initialTime?: number;
  onProgress?: (currentTime: number, duration: number) => void;
  onFinished?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
  /** Increment to pause the player from outside (e.g. when ayah audio starts). */
  pauseSignal?: number;
  /** Called when the audio fails to load/play, so the parent can fall back to another source. */
  onError?: () => void;
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AudioPlayer({
  surahNumber,
  surahName,
  reciterName,
  audioUrl,
  initialTime = 0,
  onProgress,
  onFinished,
  onPrevious,
  onNext,
  hasPrevious = true,
  hasNext = true,
  pauseSignal = 0,
  onError,
}: AudioPlayerProps) {
  const [retryKey, setRetryKey] = useState(0);
  // Hide the "resume from X" banner once the user restarts from the
  // beginning or the surah finishes — otherwise it reappears claiming
  // a resume from the old position on a finished surah.
  const [resumeHidden, setResumeHidden] = useState(false);
  const playedRef = useRef(false);
  const urlWithRetry = audioUrl;

  const { state, toggle, pause, seek, setVolume, setPlaybackRate } = useAudio(
    urlWithRetry,
    initialTime,
    onProgress,
    onFinished,
    retryKey
  );
  const progressRef = useRef<HTMLInputElement>(null);

  // Pause from outside (ayah playback takes over the speaker).
  const pauseRef = useRef(pause);
  pauseRef.current = pause;
  useEffect(() => {
    if (pauseSignal > 0) pauseRef.current();
  }, [pauseSignal]);

  useEffect(() => {
    if (state.isPlaying) playedRef.current = true;
  }, [state.isPlaying]);

  // New surah / new resume position: the banner may show again.
  useEffect(() => {
    setResumeHidden(false);
    playedRef.current = false;
  }, [audioUrl, initialTime]);

  // Report a load/play failure to the parent (offline blob -> network
  // fallback) — once per error, via a ref so the callback identity
  // never retriggers this effect.
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  useEffect(() => {
    if (state.error) onErrorRef.current?.();
  }, [state.error]);

  // ---- مؤقت إيقاف التشغيل (للاستماع قبل النوم) ----
  const [sleepMinutes, setSleepMinutes] = useState(0); // 0 = متوقف
  const sleepEndsAtRef = useRef<number | null>(null);
  const sleepTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSleepTimeout = () => {
    if (sleepTimeoutRef.current) {
      clearTimeout(sleepTimeoutRef.current);
      sleepTimeoutRef.current = null;
    }
  };

  const armSleepTimer = () => {
    clearSleepTimeout();
    if (!sleepEndsAtRef.current) return;
    const msLeft = sleepEndsAtRef.current - Date.now();
    if (msLeft <= 0) {
      pauseRef.current();
      setSleepMinutes(0);
      sleepEndsAtRef.current = null;
      return;
    }
    sleepTimeoutRef.current = setTimeout(() => {
      pauseRef.current();
      setSleepMinutes(0);
      sleepEndsAtRef.current = null;
    }, msLeft);
  };

  // Countdown runs only while playing; pausing freezes it, resuming re-arms it.
  useEffect(() => {
    if (state.isPlaying) armSleepTimer();
    else clearSleepTimeout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isPlaying]);

  useEffect(() => clearSleepTimeout, []);

  const cycleSleepTimer = () => {
    const next = sleepMinutes === 0 ? 15 : sleepMinutes === 15 ? 30 : sleepMinutes === 30 ? 60 : 0;
    setSleepMinutes(next);
    sleepEndsAtRef.current = next > 0 ? Date.now() + next * 60_000 : null;
    if (next > 0 && state.isPlaying) armSleepTimer();
    else if (next === 0) clearSleepTimeout();
  };

  const rates = [0.75, 1, 1.25, 1.5];
  const currentRateIndex = rates.indexOf(state.playbackRate);
  const nextRate = rates[(currentRateIndex + 1) % rates.length];

  const progress =
    state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;

  const finished =
    playedRef.current && !state.isPlaying && state.currentTime === 0 && state.duration > 0;
  const hasResume = initialTime > 0 && state.currentTime < 5 && !resumeHidden && !finished;

  const handleRetry = () => {
    setRetryKey((k) => k + 1);
  };

  return (
    <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
      <div className="geometric-pattern bg-primary/5 px-6 py-5 text-center">
        <div className="text-xs text-muted-foreground mb-1 truncate">{reciterName}</div>
        <div className="text-2xl font-arabic text-primary mb-1">{surahName}</div>
        <div className="text-xs text-muted-foreground">سورة رقم {surahNumber}</div>
      </div>

      <div className="px-6 py-4">
        {state.error && (
          <div className="mb-3 bg-destructive/10 rounded-xl px-3 py-3 text-center">
            <div className="text-sm text-destructive mb-2">
              تعذّر تحميل الملف الصوتي
            </div>
            <div className="text-xs text-muted-foreground mb-2">
              قد يكون الخادم مؤقتاً غير متاح أو رابط الصوت غير صحيح
            </div>
            <button
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              إعادة المحاولة
            </button>
          </div>
        )}

        {hasResume && !state.error && (
          <div className="flex items-center justify-between mb-3 bg-primary/8 rounded-xl px-3 py-2 border border-primary/20">
            <span className="text-xs text-primary font-arabic">
              متابعة من {formatTime(initialTime)}
            </span>
            <button
              onClick={() => {
                setResumeHidden(true);
                seek(0);
              }}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-2 underline"
            >
              من البداية
            </button>
          </div>
        )}

        {/* شريط التقدم باتجاه عالمي (1.0.127): الوقت الحالي يسارًا
            والمدة يمينًا والتعبئة من اليسار — كان معكوسًا في RTL. */}
        <div className="flex items-center gap-2 mb-2" dir="ltr">
          <span className="text-xs text-muted-foreground w-10 text-center tabular-nums">
            {formatTime(state.currentTime)}
          </span>
          <div className="flex-1 relative">
            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-100"
                style={{ width: `${progress}%` }}
              />
            </div>
            <input
              ref={progressRef}
              type="range"
              min={0}
              max={state.duration || 100}
              value={state.currentTime}
              onChange={(e) => {
                // Seeking to the start is a restart: hide the resume
                // banner, or it pops back up as soon as currentTime < 5.
                setResumeHidden(true);
                seek(Number(e.target.value));
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="text-xs text-muted-foreground w-10 text-center tabular-nums">
            {formatTime(state.duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1 mt-4">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setVolume(state.volume === 0 ? 1 : 0)}
              className="p-1.5 sm:p-2 rounded-full hover:bg-muted transition-colors"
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
              className="w-12 sm:w-16 h-1 accent-primary cursor-pointer"
              dir="ltr"
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={onPrevious}
              disabled={!hasPrevious}
              className="p-1.5 sm:p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
              title="السورة السابقة"
            >
              <SkipForward className="w-5 h-5 text-foreground" />
            </button>

            <button
              onClick={toggle}
              disabled={state.isLoading}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all ${
                state.isPlaying
                  ? "bg-primary text-primary-foreground playing-pulse"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              } disabled:opacity-50`}
            >
              {state.isLoading ? (
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : state.isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 translate-x-[1.5px]" />
              )}
            </button>

            <button
              onClick={onNext}
              disabled={!hasNext}
              className="p-1.5 sm:p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-30"
              title="السورة التالية"
            >
              <SkipBack className="w-5 h-5 text-foreground" />
            </button>
          </div>

          <button
            onClick={() => setPlaybackRate(nextRate)}
            className="px-1.5 sm:px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 text-xs font-sans text-muted-foreground transition-colors min-w-[40px] text-center"
          >
            {state.playbackRate}x
          </button>

          <button
            onClick={cycleSleepTimer}
            title={sleepMinutes > 0 ? `إيقاف التشغيل بعد ${sleepMinutes} دقيقة` : "مؤقت إيقاف التشغيل"}
            className={`flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg text-xs font-sans transition-colors min-w-0 sm:min-w-[44px] justify-center ${
              sleepMinutes > 0
                ? "bg-primary/10 text-primary"
                : "bg-muted hover:bg-muted/80 text-muted-foreground"
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {sleepMinutes > 0 ? `${sleepMinutes}د` : <span className="hidden sm:inline">إيقاف</span>}
          </button>
        </div>

        <div className="mt-3 flex justify-center">
          <button
            onClick={() => {
              setResumeHidden(true);
              seek(0);
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-full border border-border bg-background"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة من البداية</span>
          </button>
        </div>
      </div>
    </div>
  );
}
