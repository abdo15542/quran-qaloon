import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import {
  ArrowRight, Moon, Sun, Minus, Plus, Play, Square,
  Headphones, ChevronLeft, ChevronRight, Users, AlertTriangle,
} from "lucide-react";
import { getAyah, displayAyahText, splitAyahBasmala, BASMALA } from "@/data/quran-text";
import { SURAHS, RECITERS, getAudioUrl } from "@/data/surahs";
import { getAyahTiming } from "@/data/ayah-timings-qaloon";
import { useAyahAudio } from "@/hooks/useAyahAudio";

interface ReciterComparePageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

/** اسمع الآية بسبعة قرّاء — مقارنة تلاوة آية واحدة برواية قالون عن نافع
    بصوت القرّاء السبعة. النص من المصحف المضمّن، والصوت يُبثّ من تسجيلات
    السور الكاملة (يحتاج إنترنت)؛ التوقيت الدقيق للآية داخل التسجيل
    متوفر لمعظم السور، وإلا يُشغَّل من موضع تقريبي حتى نهاية السورة. */
export default function ReciterComparePage({ darkMode, toggleDarkMode }: ReciterComparePageProps) {
  const search = useSearch();
  const initial = useMemo(() => {
    const params = new URLSearchParams(search);
    const s = parseInt(params.get("surah") ?? "", 10);
    const a = parseInt(params.get("ayah") ?? "", 10);
    const surah = isNaN(s) ? 112 : clamp(s, 1, 114);
    const maxAyah = SURAHS[surah - 1]?.numberOfAyahs ?? 1;
    const ayah = isNaN(a) ? 2 : clamp(a, 1, maxAyah);
    return { surah, ayah };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [surah, setSurah] = useState<number>(initial.surah);
  const [ayah, setAyah] = useState<number>(initial.ayah);
  const [fontSize, setFontSize] = useState<number>(() => {
    const stored = localStorage.getItem("reciter_compare_font_size");
    return stored ? Number(stored) : 20;
  });

  const { playing, notice, error, playAyah, stop } = useAyahAudio();

  const surahInfo = SURAHS[surah - 1];
  const maxAyah = surahInfo?.numberOfAyahs ?? 1;

  // Changing the ayah stops whatever is playing (it belongs to another ayah).
  useEffect(() => {
    stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah, ayah]);

  const ayahRaw = getAyah(surah, ayah);
  const ayahText = ayahRaw ? displayAyahText(surah, ayah, ayahRaw.text) : "";
  const showBasmala =
    ayahRaw !== null &&
    splitAyahBasmala(surah, ayah, ayahRaw.text).basmala;

  const changeSurah = (n: number) => {
    const next = clamp(n, 1, 114);
    setSurah(next);
    setAyah((prev) => clamp(prev, 1, SURAHS[next - 1].numberOfAyahs));
  };

  const changeAyah = (n: number) => {
    setAyah(clamp(n, 1, maxAyah));
  };

  const toggleReciter = (reciterId: string) => {
    const isCurrent =
      playing !== null &&
      playing.reciterId === reciterId &&
      playing.surah === surah &&
      playing.ayah === ayah;
    if (isCurrent) {
      stop();
      return;
    }
    playAyah({
      url: getAudioUrl(surah, reciterId),
      reciterId,
      surah,
      ayah,
      repeat: 1,
    });
  };

  const setFontSizePersist = (v: number) => {
    setFontSize(v);
    try {
      localStorage.setItem("reciter_compare_font_size", String(v));
    } catch {
      // storage unavailable
    }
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
              <Users className="w-5 h-5" /> اسمع الآية بسبعة قرّاء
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
            اختر آية واستمع إليها بصوت سبعة من قرّاء رواية قالون عن نافع،
            لتقارن بين تلاواتهم وتتدرّب على أحكامها. النص محفوظ في التطبيق
            ويعمل دون إنترنت، أما الصوت فيُبثّ من تسجيلات السور الكاملة.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            🔊 الاستماع يحتاج إنترنت — برواية قالون عن نافع.
          </p>
        </div>

        {/* Pickers */}
        <div className="bg-card border border-border rounded-3xl p-4 mb-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs text-muted-foreground mb-1">السورة</span>
              <select
                value={surah}
                onChange={(e) => changeSurah(Number(e.target.value))}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm font-arabic"
                dir="rtl"
              >
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {toArabicNum(s.number)} — سورة {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs text-muted-foreground mb-1">
                الآية (من {toArabicNum(maxAyah)})
              </span>
              <input
                type="number"
                min={1}
                max={maxAyah}
                value={ayah}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!isNaN(n)) changeAyah(n);
                }}
                className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm text-center tabular-nums"
                dir="ltr"
              />
            </label>
          </div>
          <div className="flex items-center justify-between mt-3">
            <button
              onClick={() => changeAyah(ayah - 1)}
              disabled={ayah <= 1}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" /> الآية السابقة
            </button>
            <span className="text-xs text-muted-foreground">
              سورة {surahInfo?.name} · {toArabicNum(maxAyah)} آيات
            </span>
            <button
              onClick={() => changeAyah(ayah + 1)}
              disabled={ayah >= maxAyah}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            >
              الآية التالية <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* The ayah */}
        <div className="bg-card border border-border rounded-3xl p-5 mb-5 text-center">
          {showBasmala && (
            <div className="quran-text leading-loose mb-2" style={{ fontSize: `${fontSize}px` }} dir="rtl">
              {BASMALA}
            </div>
          )}
          {ayahRaw ? (
            <div className="quran-text leading-loose" style={{ fontSize: `${fontSize}px` }} dir="rtl">
              {ayahText}{" "}
              <span className="text-primary">﴿{toArabicNum(ayah)}﴾</span>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">الآية غير موجودة</div>
          )}
          <div className="text-xs text-muted-foreground mt-3">
            سورة {surahInfo?.name} — الآية {toArabicNum(ayah)}
          </div>
        </div>

        {/* Playback status */}
        {playing && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 p-3 mb-4 flex items-center gap-3">
            <Headphones className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="flex-1 text-sm text-emerald-800 dark:text-emerald-300">
              يُشغَّل الآن: {RECITERS.find((r) => r.id === playing.reciterId)?.name ?? ""}
              {playing.timed ? " — توقيت دقيق للآية" : " — من موضع تقريبي"}
            </span>
            <button
              data-testid="reciter-compare-stop"
              onClick={stop}
              className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0"
              title="إيقاف"
            >
              <Square className="w-4 h-4" />
            </button>
          </div>
        )}
        {notice && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3 mb-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-3 mb-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Reciters */}
        <h2 className="font-arabic text-lg font-bold mb-3 flex items-center gap-2">
          <Headphones className="w-5 h-5 text-primary" /> القرّاء السبعة
        </h2>
        <div className="space-y-2">
          {RECITERS.map((reciter) => {
            const isCurrent =
              playing !== null &&
              playing.reciterId === reciter.id &&
              playing.surah === surah &&
              playing.ayah === ayah;
            const timed = getAyahTiming(reciter.id, surah, ayah) !== null;
            return (
              <div
                key={reciter.id}
                className={`bg-card border rounded-2xl p-3 flex items-center gap-3 ${
                  isCurrent ? "border-primary ring-1 ring-primary" : "border-border"
                }`}
              >
                <span className="w-9 h-9 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <Headphones className="w-4 h-4" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-arabic text-[15px]">{reciter.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {isCurrent
                      ? playing.timed
                        ? "يُشغَّل الآن — توقيت دقيق للآية"
                        : "يُشغَّل الآن — من موضع تقريبي حتى نهاية السورة"
                      : timed
                        ? "توقيت دقيق للآية"
                        : "موضع تقريبي — يُشغَّل حتى نهاية السورة"}
                  </span>
                </span>
                <button
                  data-testid={`reciter-compare-play-${reciter.id}`}
                  onClick={() => toggleReciter(reciter.id)}
                  className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 ${
                    isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                  }`}
                  title={isCurrent ? "إيقاف" : `استمع بصوت ${reciter.name}`}
                >
                  {isCurrent ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground text-center mt-5 leading-relaxed">
          جميع التلاوات برواية قالون عن نافع. إن لم يتوفر التوقيت الدقيق لآية
          عند قارئ ما، يُشغَّل الصوت من موضع تقريبي داخل السورة ويستمر حتى
          نهايتها، ويُبيَّن ذلك بوضوح — لا يُقدَّم تشغيل تقريبي على أنه دقيق.
        </p>

        <div className="h-8" />
      </div>
    </div>
  );
}
