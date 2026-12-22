// وضع القراءة بملء الشاشة (1.0.78) — مصحف جديد للقراءة السريعة:
// (1.0.116) هذا الوضع هو الآن مصحف الجماهيرية (٦٠٢ صفحة، الترقيم
// المطبوع طبقة عرض فقط — الترقيم الكوفي ٦٢٣٦ محفوظ في كل مكان، وعدد
// آيات السورة في الترويسة هو العدد المطبوع). المصحف المدني ٦٠٤ ما زال
// موجودًا: عرض صفحات السورة في المشغّل + صفحة /mushaf. الضغط على آية
// يشغّل صوتها من تسجيل السورة الكامل (نافذة التوقيت المقاسة، أو موضع
// تقريبي حين لا يوجد توقيت بعد — انظر useAyahAudio).
// الصفحة تملأ الشاشة كلها بلا شريط علوي ولا شريط سفلي، والتنقل بين
// الصفحات بالسحب (يسار = التالية، يمين = السابقة) أو بالأسهم أو من شريط
// الأدوات الذي يظهر بضغطة زر. كل مزايا المصحف الأول محفوظة: صفحات
// مدنية ٦٠٤، عناوين السور، البسملة، تلوين التجويد + ورقة الشرح، الضغط
// على كلمة يفتح ورقتها (مع إجراءات الآية: تفسير/روايات/حفظ/مشاركة/نسخ
// + تقييم الحفظ)، والصفحة الأخيرة محفوظة بنفس مفتاح المصحف الأول —
// الوضعان يتشاركان موضعك.
// (1.0.82) مثل المصحف في الفيديو المرجعي: صفحة ورقية كريمية
// بترويسة سورة مزخرفة، وسحب أفقي صافٍ بلا ميلان (كشريط صور)،
// وشريط أيقونات سفلي بصفّين (سور/أحزاب/علامة/تفسير/بحث/سطوع/
// حول) يظهر ويختفي بضغطة زر، وتنبيه «ربع الحزب» عند كل صفحة.
// (1.0.81) قلب سلس كالمصحف الحقيقي: الصفحتان المجاورتان مرسومتان
// تحت الصفحة الجارية (التالية والسابقة)، فالسحب يكشف الصفحة التالية
// فعلًا بدل فراغ أبيض؛ الصفحة تتبع الإصبع بميلان أخف (٦°) وظل يكبر
// مع السحب، والإفلات بحركة نابضة انسيابية، والسحبة السريعة تقلب
// حتى لمسافة قصيرة. الجزء العلوي نزل قليلًا (pt-10). فهرس السور
// مع بحث سريع (اسم/رقم) يقفز لأول صفحة السورة. وتكبير/تصغير الخط
// من شريط الأدوات (يدوي ١٥–٣٦، أو تلقائي = الملاءمة الكاملة).
// (1.0.80) الضغط على آية يشغّل صوتها فقط — بلا لوحة وبلا ورقة:
// لا شيء يظهر فوق النص؛ الآية الجارية تُظلَّل بخفة فقط، والضغط
// عليها مجددًا يعيدها من أولها. ورقة الكلمة (معاني/تفسير/إجراءات)
// تُفتح بالضغطة المطوّلة على كلمة (٥٥٠ms). وقلب الصفحات باليد:
// الصفحة تتبع إصبعك أثناء السحب (إزاحة + ميلان + ظل) وتكمل دورتها
// إن تجاوزت ربع العرض، وإلا عادت مكانها — لا أزرار لتقليب الصفحات.
// (1.0.79) الصفحة كاملة بلا تمرير عمودي: الخط يتكيّف حتى تدخل الصفحة
// كلها في الشاشة. والصوت ملف MP3 لكل آية فلا حاجة لجداول توقيت.
import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Info,
  LayoutGrid,
  List,
  Moon,
  Palette,
  PanelBottom,
  Play,
  Search,
  SlidersHorizontal,
  Square,
  Sun,
  X,
} from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { quarterLabelForAyah } from "@/data/hizb-quarters";
import { SURAHS, RECITERS, buildAudioUrl } from "@/data/surahs";
import { getPageOfAyah } from "@/data/mushaf-pages";
import {
  JAMAHIRIYA_TOTAL_PAGES,
  getJamahiriyaPageRange,
  getJamahiriyaPageOfAyah,
  getJamahiriyaSurahStartPage,
  getLastJamahiriyaPage,
  setLastJamahiriyaPage,
  getPrintedNumbers,
  getPrintedSurahCount,
} from "@/data/jamahiriya";
import { getSurahAyahs, displayAyahText } from "@/data/quran-text";
import { getTranslation } from "@/data/translation-en";
import { buildJamahiriyaPageAyahs, BASMALA, type PageAyah } from "@/pages/MushafPage";
import TajweedText, { TAJWEED_LEGEND } from "@/components/TajweedText";
import WordTapText from "@/components/WordTapText";
import WordSheet from "@/components/WordSheet";
import SurahIndexSheet from "@/components/SurahIndexSheet";
import HizbSheet from "@/components/HizbSheet";
import TajweedRuleSheet from "@/components/TajweedRuleSheet";
import TafsirSheet from "@/components/TafsirSheet";
import SharePreviewSheet from "@/components/SharePreviewSheet";
import { useFavourites } from "@/hooks/useFavourites";
import { useAyahAudio } from "@/hooks/useAyahAudio";
import { copyTextToClipboard } from "@/lib/copy";
import { CURRENT_VERSION_NAME } from "@/lib/appUpdate";

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d, 10)]);
}

// [1.0.81] محتوى صفحة مصحف واحدة — يُستعمل للصفحة الجارية وللصفحتين
// المجاورتين تحتها أثناء السحب (معاينة غير تفاعلية: بلا ضغطات ولا
// تظليل). innerRef يُمرَّر للصفحة الجارية فقط لقياس الملاءمة.
function PageContent({
  page,
  fontSize,
  tajweed,
  interactive,
  selectedAyah,
  playingAyah,
  onRuleClick,
  onWordTap,
  onWordLongPress,
  onAyahTap,
  innerRef,
}: {
  page: number;
  fontSize: number;
  tajweed: boolean;
  interactive: boolean;
  // Ayah whose word sheet is open (highlighted) — null when none.
  selectedAyah: { surah: number; ayah: number } | null;
  // (1.0.134) Ayah currently playing — its marker turns red (tap = stop).
  playingAyah?: { surah: number; ayah: number } | null;
  onRuleClick: (rule: string) => void;
  // Tapping a word opens its word sheet (root / meanings / tafsir /
  // share). Tapping the ayah itself plays its audio (onAyahTap below).
  onWordTap: (surah: number, ayah: number, wordIndex: number, wordText: string) => void;
  onWordLongPress: (surah: number, ayah: number, wordIndex: number, wordText: string) => void;
  // [1.0.116] Tap an ayah to play its audio (measured window, or an
  // approximate position when no timing exists yet). Word taps stop
  // propagation in WordTapText, so they never reach this handler.
  onAyahTap: (surah: number, ayah: number) => void;
  innerRef?: React.Ref<HTMLDivElement>;
}) {
  const items = useMemo(() => buildJamahiriyaPageAyahs(page), [page]);
  // [1.0.83] ترويسة السورة تظهر فقط حيث تبدأ السورة فعلًا في هذه
  // الصفحة (آيتها الأولى) — كالمصحف المطبوع تمامًا. صفحة المتابعة
  // (مثل 521: أولها 51:7) لا تحمل ترويسة، فتتسع الصفحة للنص.
  let lastSurah = -1;
  const blocks: Array<{ type: "header"; surah: number } | { type: "ayah"; item: PageAyah }> = [];
  for (const item of items) {
    if (item.surah !== lastSurah && item.ayah.numberInSurah === 1) {
      blocks.push({ type: "header", surah: item.surah });
      lastSurah = item.surah;
    } else if (item.surah !== lastSurah) {
      lastSurah = item.surah;
    }
    blocks.push({ type: "ayah", item });
  }
  // [1.0.84] تباعد الأسطر 2.0 بأسلوب مضمّن — لا بـ leading-[1.6]:
  // قاعدة ‎.quran-text في index.css تفرض line-height: 2.6 وتغلب
  // على أداة Tailwind (غير المطبَّقة تتغلب على المطبَّقة)، فكان
  // التباعد الفعلي 2.6 والملاءمة التلقائية تُصغّر كل صفحة إلى أرضية
  // 15px (فيديو المستخدم: نص صغير وفراغ أسفل الصفحة). 2.0 هو تباعد
  // Uthman Taha القياسي للنص القرآني — الحروف تملأ الصفحة
  // كالمصحف المطبوع وتبقى للتشكيل مساحة كافية (1.6 يصطدم التشكيل).
  return (
    <div
      ref={innerRef}
      className="quran-text text-right text-[#1c1a14]"
      style={{ fontSize: `${fontSize}px`, lineHeight: 2.0 }}
      dir="rtl"
    >
      {blocks.map((b, i) =>
        b.type === "header" ? (
          <div key={`h-${b.surah}-${i}`} className="text-center my-4">
            {/* [1.0.82] ترويسة السورة كالمصحف المطبوع: إطار مزخرف
                مزدوج (أخضر/ذهبي) يحمل اسم السورة ونوعها وعدد آياتها. */}
            <div className="inline-block relative border-2 border-emerald-800/70 rounded-lg px-8 py-2">
              <span
                className="absolute inset-1 border border-amber-600/60 rounded-md pointer-events-none"
                aria-hidden
              />
              <span className="block font-arabic text-2xl text-emerald-900 leading-tight">
                سورة {SURAHS[b.surah - 1].name}
              </span>
              <span className="block text-xs text-[#6b6252] mt-0.5">
                {SURAHS[b.surah - 1].revelationType === "Meccan"
                  ? "مكية"
                  : SURAHS[b.surah - 1].revelationType === "Medinan"
                    ? "مدنية"
                    : ""}{" "}
                • {toArabicNum(getPrintedSurahCount(b.surah))} آية
                {getPrintedSurahCount(b.surah) !== SURAHS[b.surah - 1].numberOfAyahs
                  ? " (عدّ الجماهيرية)"
                  : ""}
              </span>
            </div>
          </div>
        ) : (
          <Fragment key={`${b.item.surah}-${b.item.ayah.numberInSurah}`}>
            {b.item.basmala && (
              <span className="block text-center my-3 text-[0.9em]">
                <TajweedText
                  surahNumber={b.item.surah}
                  ayahNumber={b.item.ayah.numberInSurah}
                  text={BASMALA}
                  enabled={tajweed}
                  window={[0, BASMALA.length]}
                  onRuleClick={onRuleClick}
                />
              </span>
            )}
            <span
              data-ayah={b.item.ayah.numberInSurah}
              data-surah={b.item.surah}
              onClick={interactive ? () => onAyahTap(b.item.surah, b.item.ayah.numberInSurah) : undefined}
              className={
                interactive
                  ? `cursor-pointer rounded px-0.5 transition-colors hover:bg-primary/10 ${
                      selectedAyah?.surah === b.item.surah &&
                      selectedAyah?.ayah === b.item.ayah.numberInSurah
                        ? "bg-primary/10"
                        : ""
                    }`
                  : "rounded px-0.5"
              }
            >
              <WordTapText
                surahNumber={b.item.surah}
                ayahNumber={b.item.ayah.numberInSurah}
                text={b.item.rest}
                windowBase={b.item.ayah.text.length - b.item.rest.length}
                tajweed={tajweed}
                onRuleClick={onRuleClick}
                onWordClick={interactive ? (wi, wt) => onWordTap(b.item.surah, b.item.ayah.numberInSurah, wi, wt) : undefined}
                onWordLongPress={
                  interactive
                    ? (wi, wt) =>
                        onWordLongPress(b.item.surah, b.item.ayah.numberInSurah, wi, wt)
                    : undefined
                }
              />{" "}
              {/* (1.0.134) The ayah marker ﴿N﴾ is the play button: words
                  open the meaning sheet, the marker plays/stops the ayah. */}
              <span
                role={interactive ? "button" : undefined}
                aria-label={interactive ? `تشغيل الآية ${toArabicNum(b.item.ayah.numberInSurah)}` : undefined}
                data-testid={interactive ? `reading-ayah-marker-${b.item.surah}-${b.item.ayah.numberInSurah}` : undefined}
                onClick={interactive ? (e) => { e.stopPropagation(); onAyahTap(b.item.surah, b.item.ayah.numberInSurah); } : undefined}
                className={`inline-block mx-1 px-1 text-[0.65em] rounded-full ${
                  playingAyah?.surah === b.item.surah && playingAyah?.ayah === b.item.ayah.numberInSurah
                    ? "bg-red-600 text-white"
                    : "text-primary"
                } ${interactive ? "cursor-pointer active:scale-90 transition-transform" : ""}`}
              >﴿{getPrintedNumbers(b.item.surah, b.item.ayah.numberInSurah).map(toArabicNum).join("، ")}﴾</span>{" "}
            </span>
          </Fragment>
        ),
      )}
    </div>
  );
}

// [1.0.104] الصفحات الثلاث كانت تُعاد كتابتها عند كل قلبة
// (788 وسمًا) — فتُحفَظ الصفحة المُصيَّرة: مع خصائص مستقرة
// يتخطى React إعادة رسم المعاينات حين لا يتغير محتواها.
const MemoPageContent = memo(PageContent);

// [1.0.82] زر أيقونة في الشريط السفلي: أيقونة + تسمية صغيرة.
function BarButton({
  icon,
  label,
  onClick,
  disabled,
  active,
  danger,
  testId,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  testId?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1 active:bg-muted/60 transition-colors ${
        disabled ? "opacity-40" : ""
      } ${danger ? "text-red-600" : active ? "text-primary" : "text-foreground"}`}
      aria-label={label}
      title={label}
    >
      {icon}
      <span className="text-[10px] leading-none">{label}</span>
    </button>
  );
}

export default function ReadingMode({
  darkMode,
  toggleDarkMode,
}: {
  darkMode: boolean;
  toggleDarkMode: () => void;
}) {
  const [, params] = useRoute("/reading/:page");
  const [, navigate] = useLocation();
  const [page, setPage] = useState<number>(() => {
    const p = params?.page ? parseInt(params.page, 10) : NaN;
    if (!isNaN(p) && p >= 1 && p <= JAMAHIRIYA_TOTAL_PAGES) return p;
    return getLastJamahiriyaPage();
  });
  const [jump, setJump] = useState("");
  const [showTools, setShowTools] = useState(false);
  const [showIndex, setShowIndex] = useState(false);
  // [1.0.82] شريط الأيقونات السفلي (مثل التطبيق المرجعي): مخفي
  // أثناء القراءة، ويظهر بضغطة زر أسفل اليمين، ويختفي من زر
  // «إخفاء» فيه. قائمة الأحزاب وحوار «حول التطبيق» ونافذة
  // السطوع والعلامة المحفوظة كلها هنا.
  const [showBottomBar, setShowBottomBar] = useState(false);
  const [showHizb, setShowHizb] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showBrightness, setShowBrightness] = useState(false);
  const [bookmarkPage, setBookmarkPage] = useState<number | null>(() => {
    try {
      const v = parseInt(localStorage.getItem("quran_bookmark_page") ?? "", 10);
      return isNaN(v) || v < 1 || v > JAMAHIRIYA_TOTAL_PAGES ? null : v;
    } catch {
      return null;
    }
  });
  const [brightness, setBrightness] = useState<number>(() => {
    try {
      const v = parseInt(localStorage.getItem("quran_reading_brightness") ?? "100", 10);
      return isNaN(v) ? 100 : Math.max(20, Math.min(100, v));
    } catch {
      return 100;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("quran_reading_brightness", String(brightness));
    } catch {
      // storage unavailable
    }
  }, [brightness]);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const [quarterToast, setQuarterToast] = useState<string | null>(null);
  useEffect(() => {
    if (!infoToast) return;
    const t = window.setTimeout(() => setInfoToast(null), 2500);
    return () => window.clearTimeout(t);
  }, [infoToast]);
  // [1.0.81] حجم الخط اليدوي: 0 = تلقائي (ملاءمة الصفحة كاملة).
  const [manualFont, setManualFont] = useState<number>(() => {
    try {
      const v = parseInt(localStorage.getItem("quran_reading_font_size") ?? "0", 10);
      return isNaN(v) ? 0 : v;
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("quran_reading_font_size", String(manualFont));
    } catch {
      // storage unavailable
    }
  }, [manualFont]);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  // Keep the page in sync when the URL changes from outside (e.g. a
  // pasted link): the route renders a stable element, so the component
  // is NOT remounted on navigation — without this, an external
  // /reading/:page link would leave the old page on screen.
  useEffect(() => {
    const p = params?.page ? parseInt(params.page, 10) : NaN;
    if (!isNaN(p) && p >= 1 && p <= JAMAHIRIYA_TOTAL_PAGES && p !== page) setPage(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.page]);

  // تلوين التجويد — المفتاح نفسه المستعمل في المشغّل والمصحف الأول.
  const [tajweed, setTajweed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("quran_tajweed_enabled") !== "0";
    } catch {
      return true;
    }
  });
  const toggleTajweed = () => {
    setTajweed((v) => {
      try {
        localStorage.setItem("quran_tajweed_enabled", v ? "0" : "1");
      } catch {
        // storage unavailable
      }
      return !v;
    });
  };

  const [selectedRule, setSelectedRule] = useState<string | null>(null);
  // [1.0.116] Tap-ayah audio (declared before selectedAyah, which
  // highlights the playing ayah).
  const ayahAudio = useAyahAudio();
  const [wordSheet, setWordSheet] = useState<{
    surahNumber: number;
    ayahNumber: number;
    wordIndex: number;
    wordText: string;
  } | null>(null);
  // Ayah highlighted on the page: while its word sheet is open, or
  // while its audio is playing.
  const selectedAyah = wordSheet
    ? { surah: wordSheet.surahNumber, ayah: wordSheet.ayahNumber }
    : ayahAudio.playing
      ? { surah: ayahAudio.playing.surah, ayah: ayahAudio.playing.ayah }
      : null;
  // A page can span two surahs, so tafsir/share targets carry both.
  const [tafsirTarget, setTafsirTarget] = useState<{ surah: number; ayah: number } | null>(null);
  const [shareTarget, setShareTarget] = useState<{ surah: number; ayah: number } | null>(null);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const { isFavourite, toggleFavourite } = useFavourites();

  // [1.0.116] Tap-ayah audio is back: tapping an ayah plays it from
  // the reciter's whole-surah recording (measured timing window, or an
  // approximate position when no timing exists yet — the notice says so).
  // Network only here (no offline blob in reading mode); tapping the
  // playing ayah again stops it. Tapping a word opens its word sheet
  // (below); long-press does the same.
  const handleAyahTap = useCallback((s: number, a: number) => {
    if (ayahAudio.playing?.surah === s && ayahAudio.playing?.ayah === a) {
      ayahAudio.stop();
      return;
    }
    let stored = "";
    try {
      stored = localStorage.getItem("quran_reciter") ?? "";
    } catch {
      // storage unavailable
    }
    const reciter = RECITERS.find((r) => r.id === stored) ?? RECITERS[0];
    ayahAudio.playAyah({
      url: buildAudioUrl(reciter, s),
      reciterId: reciter.id,
      surah: s,
      ayah: a,
      repeat: 1,
    });
  }, [ayahAudio]);
  // Approximate-playback notice / error: show as the info toast.
  useEffect(() => {
    if (ayahAudio.notice) setInfoToast(ayahAudio.notice);
  }, [ayahAudio.notice]);
  useEffect(() => {
    if (ayahAudio.error) setInfoToast(ayahAudio.error);
  }, [ayahAudio.error]);

  // Exit the selected-ayah mode: close the word sheet.
  const exitAyahMode = useCallback(() => {
    setWordSheet(null);
  }, []);

  const range = getJamahiriyaPageRange(page);

  // [1.0.82] أول آية في الصفحة — لتفسير الصفحة ولتنبيه ربع الحزب.
  const firstPageAyah = useMemo(() => buildJamahiriyaPageAyahs(page)[0] ?? null, [page]);

  // [1.0.82] تنبيه ربع الحزب عند كل صفحة (مثل الفيديو): تسمية
  // الربع الذي تنتمي إليه أول آية في الصفحة، يظهر ٢٫٥ ثانية.
  // [1.0.127] يظهر فقط عند تغيّر الربع فعلًا عن الصفحة السابقة —
  // كان يظهر عند كل قلبة فيغطي آخر سطر باستمرار.
  const prevQuarterRef = useRef<string | null>(null);
  useEffect(() => {
    if (!firstPageAyah) return;
    const label = quarterLabelForAyah(firstPageAyah.surah, firstPageAyah.ayah.numberInSurah);
    if (prevQuarterRef.current === label) return;
    const first = prevQuarterRef.current === null;
    prevQuarterRef.current = label;
    if (first) return;
    setQuarterToast(label);
    const t = window.setTimeout(() => setQuarterToast(null), 2500);
    return () => window.clearTimeout(t);
  }, [firstPageAyah]);

  // Keep the URL and the last-read page in sync. Turning the page stops
  // a playing ayah (it just left the screen).
  useEffect(() => {
    ayahAudio.stop();
    setLastJamahiriyaPage(page);
    if (params?.page !== String(page)) {
      navigate(`/reading/${page}`, { replace: true });
    }
    contentRef.current?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // [1.0.92] الحشوة العلوية تُقاس من الشريط نفسه، لا رقم ثابت:
  // 1.0.85 قدّر 129px فصارت 140px، و1.0.91 قاس 137px فصارت
  // 150px، ومع ذلك عاد الطلب «نزّله قليلًا» — لأن ارتفاع الشريط
  // يتغير مع الجهاز وحجم خط النظام والتفاف الدليل، فأي رقم ثابت
  // سيخطئ على هاتف ما. ResizeObserver يقيس الشريط العلوي حيًا
  // (+16px هامش) وتُعاد الملاءمة مع كل قياس جديد.
  const toolsTopRef = useRef<HTMLDivElement | null>(null);
  const [toolsTopH, setToolsTopH] = useState(0);
  useEffect(() => {
    if (!showTools) return;
    const el = toolsTopRef.current;
    if (!el) return;
    const measure = () => setToolsTopH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showTools, tajweed]);
  const toolsPadTopPx = showTools ? toolsTopH + 16 : 40;

  // [1.0.79] الصفحة كاملة: كيّف حجم الخط حتى تدخل الصفحة كلها في
  // الشاشة بلا تمرير عمودي. يبدأ من ٣٠ ويصغّر درجة درجة حتى يتسع
  // المحتوى (أرضية ١٥). يعاد القياس عند تغيير الصفحة أو التجويد
  // أو عند تدوير الجهاز أو تغيير حجم النافذة. سطر النص هنا ١٫٦
  // (لا ٢٫٠ كالمشغّل) لأن صفحة مدنية كاملة (١٥ سطرًا) لا تدخل في
  // شاشة ٣٦٠×٨٠٤ بخط كبير وبتباعد واسع — السطر الأضيق هو ما يجعل
  // الصفحة كاملة ممكنة، وهو قريب من تباعد المصحف المطبوع نفسه.
  // [1.0.80] لا لوحة آية بعد اليوم، فلا تمرير لإظهارها ولا إعادة
  // قياس بسببها.
  // [1.0.81] خط يدوي (manualFont > 0): يُستعمل كما هو؛ وإن زاد عن
  // الشاشة يُمرَّر عموديًا (الحاوية قابلة للتمرير أصلًا).
  const [fitFontSize, setFitFontSize] = useState(30);
  // [1.0.104] الملاءمة كانت حلقة خطية حتى 15 قياسًا قسريًا
  // (إعادة تخطيط كاملة للصفحة عند كل قياس) عند كل قلبة —
  // فصارت بحثًا ثنائيًا (≤5 قياسات) مع حفظ النتيجة لكل صفحة.
  const fitCacheRef = useRef(new Map<string, number>());
  const fitPage = useCallback(() => {
    const el = contentRef.current;
    const inner = innerRef.current;
    if (!el || !inner) return;
    if (manualFont > 0) {
      inner.style.fontSize = `${manualFont}px`;
      setFitFontSize(manualFont);
      return;
    }
    const key = `${page}|${showBottomBar ? 1 : 0}|${showTools ? 1 : 0}|${toolsTopH}`;
    const cached = fitCacheRef.current.get(key);
    if (cached != null) {
      inner.style.fontSize = `${cached}px`;
      setFitFontSize(cached);
      return;
    }
    const fits = (s: number) => {
      inner.style.fontSize = `${s}px`;
      return el.scrollHeight <= el.clientHeight;
    };
    let size: number;
    if (fits(30)) {
      size = 30;
    } else {
      let lo = 15;
      let hi = 29;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (fits(mid)) lo = mid;
        else hi = mid - 1;
      }
      size = lo;
    }
    fitCacheRef.current.set(key, size);
    setFitFontSize(size);
  }, [manualFont, page, showBottomBar, showTools, toolsTopH]);
  useLayoutEffect(() => {
    fitPage();
  }, [page, tajweed, manualFont, showBottomBar, showTools, fitPage, toolsTopH]);
  // [1.0.84] أعد الملاءمة بعد تحميل خط Uthman Taha: القياس الأول
  // يجري بخط بديل أعرض فيُصغّر الخط أكثر من اللازم (19px بدل 21px
  // في ص69 — أثبته الفحص)، وإعادة القياس بعد تبديل الخط تصل للحد
  // الأقصى الصحيح.
  useEffect(() => {
    let on = true;
    document.fonts?.ready.then(() => {
      // الخط الحقيقي يبدّل المقاسات — الحفظ القديم (بخط بديل) باطل.
      if (on) {
        fitCacheRef.current.clear();
        fitPage();
      }
    });
    return () => {
      on = false;
    };
  }, [fitPage]);
  useEffect(() => {
    const onResize = () => {
      fitCacheRef.current.clear();
      fitPage();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fitPage]);

  const goTo = useCallback((p: number) => {
    if (p >= 1 && p <= JAMAHIRIYA_TOTAL_PAGES) setPage(p);
  }, []);

  // [1.0.104] ردّا النداء كانا سهمين مضمّنين يُعاد إنشاؤهما عند كل
  // رسم — فيكسرا حفظ PageContent. الآن مرجعان ثابتان.
  // 1.0.115: tap a word (or long-press it) opens its word sheet.
  const handleWordTap = useCallback(
    (s: number, a: number, wi: number, wt: string) =>
      setWordSheet({ surahNumber: s, ayahNumber: a, wordIndex: wi, wordText: wt }),
    [],
  );
  const handleWordLongPress = handleWordTap;

  // [1.0.82] العلامة: حفظ الصفحة الجارية، والقفز إلى المحفوظة.
  const saveBookmark = useCallback(() => {
    try {
      localStorage.setItem("quran_bookmark_page", String(page));
    } catch {
      // storage unavailable
    }
    setBookmarkPage(page);
    setInfoToast(`تم حفظ العلامة في صفحة ${toArabicNum(page)}`);
  }, [page]);

  const goBookmark = useCallback(() => {
    if (!bookmarkPage) {
      setInfoToast("لا توجد علامة محفوظة بعد");
      return;
    }
    // [1.0.85] وأنت على صفحة العلامة أصلًا لا يحدث شيء مرئي —
    // أعطِ تأكيدًا بدل الصمت حتى لا تبدو كأن الزر لا يعمل.
    if (bookmarkPage === page) {
      setInfoToast("أنت في صفحة العلامة الآن");
      return;
    }
    goTo(bookmarkPage);
  }, [bookmarkPage, page, goTo]);

  // [1.0.82] تفسير الصفحة: تفسير أول آية فيها.
  const openPageTafsir = useCallback(() => {
    if (firstPageAyah) {
      setTafsirTarget({ surah: firstPageAyah.surah, ayah: firstPageAyah.ayah.numberInSurah });
    }
  }, [firstPageAyah]);

  // [1.0.81] تكبير/تصغير الخط: من الحجم الملائم الحالي إن كان
  // تلقائيًا، وإلا من اليدوي؛ بين ١٥ و٣٦.
  const bumpFont = (delta: number) => {
    setManualFont((prev) => {
      const base = prev > 0 ? prev : fitFontSize;
      return Math.max(15, Math.min(36, base + delta));
    });
  };

  // [1.0.82] قلب الصفحة باليد — كشريط صور صافٍ (مثل الفيديو):
  // لا ميلان إطلاقًا، الصفحة تنزلق أفقيًا فقط وتكشف التالية تحتها،
  // وعند الإكمال تنزلق خارج الشاشة وتظهر الجديدة في مكانها فورًا
  // بلا انزلاق دخول — الصفحة الجديدة هي نفسها المعاينة التي
  // كُشفت أثناء السحب، فلا قفزة تُرى. (1.0.81) السحب يكشف
  // الصفحة التالية فعلًا بدل فراغ أبيض؛ الإفلات بحركة انسيابية
  // نابضة (٣٨٠ms مع تجاوز خفيف)، والسحبة السريعة تقلب حتى
  // لمسافة قصيرة (>٠٫٥ بكسل/ms و>٤٠ بكسل). عند أول صفحة أو
  // آخرها يُقاوَم السحب (مطاط) ويعود دائمًا. السحب حركة لا نقرة،
  // فيُكبَت النقر الذي يليه حتى لا يُشغَّل صوت آية بالخطأ.
  // (بلا setPointerCapture: الالتقاط يغيّر هدف النقر فيكسر ضغطة
  // الكلمة؛ وtouch-pan-y على الحاوية يكفي ليوصل السحب الأفقي.)
  // [1.0.104] القلبة أقصر: انزلاق الخروج 300ms ← 200ms (كقلب
  // صفحة كتاب حقيقي)، والارتداد النابض 380ms ← 260ms.
  // [1.0.105] قلبة ورق حقيقية: الصفحة تتبع الإصبع 1:1
  // (translate3d عبر rAF) وتتقشر حول حافة العمود (rotateY حتى
  // 55° مع منظور 1500px + ظل طية)، والتالية ظاهرة تحتها.
  // الالتزام بالسرعة اللحظية (آخر 120ms) لا بمتوسط الإيماءة —
  // نقرة سريعة بعد إمساك طويل تُكمل القلبة؛ وعتبة السحب
  // البطيء 15% بدل 25%؛ والارتداد 150ms؛ وبلا قفل بين القلبات
  // (المعلّقة تُستكمل فورًا عند اللمسة التالية).
  const flipRef = useRef<HTMLDivElement | null>(null);
  const previewNextRef = useRef<HTMLDivElement | null>(null);
  const previewPrevRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; dragging: boolean; dir: 1 | -1 | null; startT: number } | null>(null);
  const swipedRef = useRef(false);
  // [1.0.105] قلبة ورق: الغلاف الداخلي يدور (rotateY) حول حافة
  // العمود بينما الخارجي ينزلق 1:1 مع الإصبع؛ والظل على الطية.
  const curlRef = useRef<HTMLDivElement | null>(null);
  const foldRef = useRef<HTMLDivElement | null>(null);
  // قلبة معلّقة (انزلاق الخروج 200ms) — تُستكمل فورًا عند لمسة
  // جديدة بدل قفل الإدخال (turningRef في 1.0.104 كان يسقط
  // السحبة الثانية السريعة).
  const pendingTurnRef = useRef<number | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  // عينات حركة أخيرة لحساب سرعة لحظية (لا متوسط الإيماءة كلها).
  const moveSamplesRef = useRef<{ t: number; x: number }[]>([]);

  // [1.0.104] المعاينات (السابقة/التالية) كانت تُبنى مع كل قلبة،
  // فتتضاعف كلفة القلبة ثلاث مرات (788 وسمًا). الآن تُبنى بعد
  // القلبة بقليل (60ms) — فالقلبة نفسها ترسم صفحة واحدة فقط —
  // وتُزامَن فورًا عند بدء السحب التالي إن تأخرت.
  const [previewPage, setPreviewPage] = useState(page);
  useEffect(() => {
    if (previewPage === page) return;
    const t = window.setTimeout(() => setPreviewPage(page), 60);
    return () => window.clearTimeout(t);
  }, [page, previewPage]);

  // [1.0.105] طبقة ثانية لمنع تحديد النص: مستمع أصلي يمنع
  // selectstart حتى لو تجاوز عنصر متداخل select-none يومًا —
  // فأي تحديد متبقٍّ يعيد إحياء سحب النص الأصلي وإلغاء المؤشر.
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const block = (e: Event) => e.preventDefault();
    el.addEventListener("selectstart", block);
    return () => el.removeEventListener("selectstart", block);
  }, []);

  // [1.0.85] سلاسة القلب: تطبيق التحويل كان يجري مع كل حدث مؤشر
  // (ظل يُعاد حسابه + فلتر المعاينة + قراءة عرض) فيعيد رسم ثلاث
  // صفحات ملوّنة — فيتقطّع على الهاتف. الآن: عرض يُحفظ عند بدء
  // السحب، ظل ثابت، فلتر بخطوات 5%، وتحويل translate3d عبر rAF.
  const dragRafRef = useRef<number | null>(null);
  const pendingDxRef = useRef<number | null>(null);
  const dragWidthRef = useRef(360);
  const lastFilterRef = useRef(-1);

  const cancelDragRaf = useCallback(() => {
    if (dragRafRef.current != null) {
      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = null;
    }
    pendingDxRef.current = null;
  }, []);

  const applyDragFrame = useCallback(() => {
    dragRafRef.current = null;
    const el = flipRef.current;
    const curl = curlRef.current;
    const fold = foldRef.current;
    const d = dragRef.current;
    const eff = pendingDxRef.current;
    if (!el || !d || eff == null || !d.dragging) return;
    el.style.transition = "none";
    el.style.transform = `translate3d(${eff}px, 0, 0)`;
    const w = dragWidthRef.current;
    const threshold = Math.max(54, w * 0.15);
    // [1.0.105] تقشير الورق: الغلاف يدور حول حافة العمود
    // (يسارًا للتالية، يمينًا للسابقة) حتى 55° أثناء السحب،
    // وظل الطية يشتد مع التقدّم — فتبدو الصفحة ورقة تُقلب لا
    // لوحة تنزلق. التقدّم من |eff| فيتطابق مع موضع الإصبع.
    const p = Math.min(1, Math.abs(eff) / w);
    if (curl && d.dir) {
      curl.style.transition = "none";
      curl.style.transformOrigin = d.dir === 1 ? "left center" : "right center";
      curl.style.transform = ""; // [1.0.127] بلا دوران: انزلاق نظيف فقط
    }
    if (fold) {
      fold.style.transition = "none";
      fold.style.opacity = String(p * 0.55);
    }
    const q = Math.round(Math.min(1, Math.abs(eff) / threshold) / 0.05);
    if (q !== lastFilterRef.current && d.dir) {
      lastFilterRef.current = q;
      const pv = d.dir === 1 ? previewNextRef.current : previewPrevRef.current;
      if (pv) pv.style.filter = `brightness(${0.88 + 0.12 * (q * 0.05)})`;
    }
  }, []);

  const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

  const hidePreviews = useCallback((animate: boolean) => {
    for (const pv of [previewNextRef.current, previewPrevRef.current]) {
      if (!pv) continue;
      pv.style.transition = animate ? "opacity 200ms ease-out" : "none";
      pv.style.opacity = "0";
      pv.style.filter = "";
      pv.style.top = "";
    }
  }, []);

  const showPreview = useCallback(
    (dir: 1 | -1, progress: number) => {
      const pv = dir === 1 ? previewNextRef.current : previewPrevRef.current;
      const other = dir === 1 ? previewPrevRef.current : previewNextRef.current;
      if (other) {
        other.style.transition = "none";
        other.style.opacity = "0";
        other.style.filter = "";
      }
      if (!pv) return;
      pv.style.transition = "none";
      pv.style.opacity = "1";
      // المعاينة تلتصق بأعلى ما يُرى (قد تكون الصفحة مُمرَّرة بخط يدوي).
      pv.style.top = `${contentRef.current?.scrollTop ?? 0}px`;
      pv.style.filter = `brightness(${0.88 + 0.12 * Math.min(1, progress)})`;
    },
    []
  );

  const resetFlip = useCallback(
    (animate: boolean) => {
      cancelDragRaf();
      const el = flipRef.current;
      const curl = curlRef.current;
      const fold = foldRef.current;
      // [1.0.105] الارتداد 150ms بتسارع خارجي بلا تجاوز —
      // كصفحة كتاب تعود لمكانها بخفة.
      const t = animate ? `150ms ${EASE_OUT}` : "none";
      if (el) {
        el.style.transition = animate ? `transform ${t}, opacity ${t}` : "none";
        el.style.transform = "";
        el.style.opacity = "";
        el.style.boxShadow = "";
      }
      if (curl) {
        curl.style.transition = animate ? `transform ${t}` : "none";
        curl.style.transform = "";
      }
      if (fold) {
        fold.style.transition = animate ? "opacity 150ms ease-out" : "none";
        fold.style.opacity = "0";
      }
    },
    [EASE_OUT, cancelDragRaf]
  );

  // [1.0.105] بلا قفل: قلبة معلّقة تُستكمل فورًا عند أي لمسة
  // جديدة — فالقلبات المتتالية السريعة تعمل كلها.
  const flushPendingTurn = useCallback(() => {
    if (pendingTurnRef.current == null) return;
    window.clearTimeout(pendingTurnRef.current);
    pendingTurnRef.current = null;
    const target = pendingTargetRef.current;
    pendingTargetRef.current = null;
    if (target != null) {
      goTo(target);
      hidePreviews(false);
      resetFlip(false);
    }
  }, [goTo, hidePreviews, resetFlip]);

  const onPointerDown = (e: React.PointerEvent) => {
    flushPendingTurn();
    // [1.0.104] معاينة متأخرة (قلبة متتالية سريعة) تُبنى الآن قبل
    // أن يكشفها السحب — فلا تُكشف صفحة خاطئة.
    if (previewPage !== page) setPreviewPage(page);
    dragRef.current = { x: e.clientX, y: e.clientY, dragging: false, dir: null, startT: performance.now() };
    moveSamplesRef.current = [{ t: performance.now(), x: e.clientX }];
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    const el = flipRef.current;
    if (!d || !el) return;
    flushPendingTurn();
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        dragRef.current = null; // تمرير عمودي — ليس سحب صفحة
        return;
      }
      if (Math.abs(dx) <= 10) return;
      d.dragging = true;
      dragWidthRef.current = contentRef.current?.clientWidth ?? 360;
      lastFilterRef.current = -1;
      // ظل ثابت طوال السحب بدل إعادة حسابه مع كل حركة.
      el.style.boxShadow = "0 18px 40px rgba(0,0,0,0.35)";
    }
    // [1.0.105] عينات حركة أخيرة (آخر 150ms) لحساب سرعة لحظية
    // عند الإفلات — لا متوسط الإيماءة كلها منذ اللمس.
    const now = performance.now();
    const samples = moveSamplesRef.current;
    samples.push({ t: now, x: e.clientX });
    while (samples.length > 1 && samples[0].t < now - 150) samples.shift();
    const dir: 1 | -1 = dx < 0 ? 1 : -1; // يسار = التالية، يمين = السابقة
    const w = dragWidthRef.current;
    const threshold = Math.max(54, w * 0.15);
    if (d.dir !== dir) {
      d.dir = dir;
      showPreview(dir, Math.abs(dx) / threshold);
      // ظل الطية عند حافة العمود (يسارًا للتالية، يمينًا للسابقة).
      const fold = foldRef.current;
      if (fold)
        fold.style.background =
          dir === 1
            ? "linear-gradient(to right, rgba(0,0,0,0.30), rgba(0,0,0,0) 35%)"
            : "linear-gradient(to left, rgba(0,0,0,0.30), rgba(0,0,0,0) 35%)";
    }
    // مطاط عند الحدود: لا صفحة بعد الأخيرة ولا قبل الأولى.
    let eff = dx;
    if ((dx < 0 && page >= JAMAHIRIYA_TOTAL_PAGES) || (dx > 0 && page <= 1)) eff = dx * 0.4;
    // [1.0.85] طبّق التحويل مرة واحدة لكل إطار (rAF) بدل كل حدث.
    pendingDxRef.current = eff;
    if (dragRafRef.current == null) {
      dragRafRef.current = requestAnimationFrame(applyDragFrame);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    flushPendingTurn();
    const d = dragRef.current;
    const samples = moveSamplesRef.current;
    dragRef.current = null;
    moveSamplesRef.current = [];
    cancelDragRaf();
    if (!d || !d.dragging) return;
    const dx = e.clientX - d.x;
    const w = contentRef.current?.clientWidth ?? 360;
    // [1.0.105] عتبة صغيرة للسحب البطيء (15% بدل 25%)،
    // والالتزام بالسرعة اللحظية: نقرة سريعة قصيرة تُكمل القلبة
    // حتى بعد إمساك طويل — السرعة من آخر 120ms لا من اللمس.
    const threshold = Math.max(54, w * 0.15);
    const now = performance.now();
    const recent = samples.filter((s) => now - s.t <= 120);
    let v = 0;
    let recentDx = 0;
    if (recent.length >= 2) {
      recentDx = recent[recent.length - 1].x - recent[0].x;
      v = recentDx / Math.max(1, recent[recent.length - 1].t - recent[0].t);
    }
    const flick = Math.abs(v) > 0.6 && Math.abs(recentDx) >= 20;
    // اتجاه الالتزام من الحركة الأخيرة لا من الإزاحة الكلية —
    // سحبة ذهابًا وإيابًا ثم نقرة سريعة تلتزم باتجاه النقرة.
    const dir: 1 | -1 =
      Math.abs(recentDx) >= 20 ? (recentDx < 0 ? 1 : -1) : dx < 0 ? 1 : -1;
    const atEdge = (dir === 1 && page >= JAMAHIRIYA_TOTAL_PAGES) || (dir === -1 && page <= 1);
    // أي سحب — حتى المرتد — يكبت النقرة التي تليه.
    swipedRef.current = true;
    window.setTimeout(() => {
      swipedRef.current = false;
    }, 150);
    if (Math.abs(dx) < threshold && !flick) {
      hidePreviews(true);
      resetFlip(true);
      return;
    }
    if (atEdge) {
      hidePreviews(true);
      resetFlip(true);
      return;
    }
    // أكمل الدورة: الصفحة تتقشر (تدور حتى 80° حول حافة العمود)
    // وتنزلق خارج الشاشة في 200ms، والجديدة — وهي نفسها المعاينة
    // التي كُشفت — تظهر في مكانها فورًا بلا انزلاق دخول.
    // [1.0.83] الانزلاق يستمر في اتجاه السحب نفسه (يسارًا
    // للتالية، يمينًا للسابقة) — لا يرتدّ عبر الشاشة عكس السحب.
    const el = flipRef.current;
    const curl = curlRef.current;
    if (el) {
      el.style.transition = `transform 200ms ${EASE_OUT}, opacity 200ms ${EASE_OUT}`;
      el.style.transform = `translate3d(${-dir * (w + 80)}px, 0, 0)`;
      el.style.opacity = "0.7";
    }
    if (curl) {
      curl.style.transition = `transform 200ms ${EASE_OUT}`;
      curl.style.transform = ""; // [1.0.127] بلا دوران عند الإفلات
    }
    const target = page + dir;
    pendingTargetRef.current = target;
    pendingTurnRef.current = window.setTimeout(() => {
      pendingTurnRef.current = null;
      pendingTargetRef.current = null;
      goTo(target);
      hidePreviews(false);
      resetFlip(false);
    }, 200);
  };

  const onPointerCancel = () => {
    dragRef.current = null;
    moveSamplesRef.current = [];
    cancelDragRaf();
    // قلبة معلّقة تُستكمل وحدها في موعدها؛ الإلغاء يعيد فقط
    // السحب الجاري إلى مكانه.
    if (pendingTurnRef.current == null) {
      hidePreviews(true);
      resetFlip(true);
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (swipedRef.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  // أسهم لوحة المفاتيح للتنقل (اليسار = التالية في اتجاه القراءة).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (wordSheet || tafsirTarget != null || shareTarget != null) return;
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") goTo(page + 1);
      if (e.key === "ArrowRight") goTo(page - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, wordSheet, tafsirTarget, shareTarget, goTo]);

  const handleCopyAyah = useCallback(
    async (surah: number, ayahNumber: number) => {
      const ayah = getSurahAyahs(surah)[ayahNumber - 1];
      if (!ayah) return;
      const text = `${displayAyahText(surah, ayahNumber, ayah.text)} ﴿${toArabicNum(ayahNumber)}﴾\nسورة ${SURAHS[surah - 1].name} — الآية ${toArabicNum(ayahNumber)}`;
      const ok = await copyTextToClipboard(text);
      if (ok) {
        setCopiedAyah(ayahNumber);
        if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedAyah(null), 2000);
      }
    },
    []
  );

  const sharePreviewData = (() => {
    if (shareTarget == null) return null;
    const ayah = getSurahAyahs(shareTarget.surah)[shareTarget.ayah - 1];
    if (!ayah) return null;
    return {
      ayahText: displayAyahText(shareTarget.surah, shareTarget.ayah, ayah.text),
      surahName: SURAHS[shareTarget.surah - 1].name,
      surahNumber: shareTarget.surah,
      ayahNumber: shareTarget.ayah,
      translation: getTranslation(shareTarget.surah, shareTarget.ayah),
    };
  })();

  const startSurah = range ? SURAHS[range.startSurah - 1] : null;
  const endSurah = range ? SURAHS[range.endSurah - 1] : null;

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col" data-testid="reading-mode">
      {/* The page itself — full screen. The top range line and the footer
          hint were removed in 1.0.79: the pill below already shows the
          page, and the fit measures only the page itself. */}
      <div
        ref={contentRef}
        className="flex-1 overflow-y-auto overscroll-contain touch-pan-y relative bg-[#f8f2dc] select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
        onContextMenu={(e) => e.preventDefault()}
        // [1.0.105] منع تحديد النص والسحب الأصلي: السحب الأفقي فوق
        // نص قابل للتحديد كان ينشئ تحديدًا (مرساته على كلمة)، فالسحبة
        // التالية فوقه تبدأ سحب نص أصليًا (dragstart) فيلغي المتصفح
        // تدفق المؤشر (pointercancel) ويموت السحب — فتبدو الصفحة
        // عالقة في المنتصف وكل قلبة بعدها تفشل. لا شيء في التطبيق
        // يقرأ تحديد DOM (النسخ عبر navigator.clipboard من البيانات).
        onDragStart={(e) => e.preventDefault()}
      >
        {/* [1.0.81] الصفحتان المجاورتان تحت الجارية — السحب يكشف
            التالية (أو السابقة) فعلًا بدل فراغ أبيض. شفافة حتى يبدأ
            السحب (opacity تُدار مباشرة من معالجات المؤشر). */}
        {page < JAMAHIRIYA_TOTAL_PAGES && (
          <div
            ref={previewNextRef}
            data-testid="reading-preview-next"
            className={`absolute inset-0 px-5 pb-6 overflow-hidden pointer-events-none bg-[#f8f2dc]`}
            style={{ opacity: 0, paddingTop: toolsPadTopPx }}
            aria-hidden
          >
            <MemoPageContent
              page={previewPage + 1}
              fontSize={fitFontSize}
              tajweed={tajweed}
              interactive={false}
              selectedAyah={null}
              onRuleClick={setSelectedRule}
              onWordTap={() => {}}
              onWordLongPress={() => {}}
              onAyahTap={() => {}}
            />
          </div>
        )}
        {page > 1 && (
          <div
            ref={previewPrevRef}
            data-testid="reading-preview-prev"
            className={`absolute inset-0 px-5 pb-6 overflow-hidden pointer-events-none bg-[#f8f2dc]`}
            style={{ opacity: 0, paddingTop: toolsPadTopPx }}
            aria-hidden
          >
            <MemoPageContent
              page={previewPage - 1}
              fontSize={fitFontSize}
              tajweed={tajweed}
              interactive={false}
              selectedAyah={null}
              onRuleClick={setSelectedRule}
              onWordTap={() => {}}
              onWordLongPress={() => {}}
              onAyahTap={() => {}}
            />
          </div>
        )}
        <div
          ref={flipRef}
          className={`relative min-h-full px-5 pb-6 bg-[#f8f2dc]`}
          style={{ willChange: "transform", paddingTop: toolsPadTopPx }}
        >
          {/* [1.0.105] غلاف التقشير: يدور حول حافة العمود
              (rotateY مع منظور) بينما الخارجي ينزلق 1:1 مع
              الإصبع — فتبدو الصفحة ورقة تُقلب لا لوحة تنزلق. */}
          <div
            ref={curlRef}
            data-testid="reading-curl"
            className="relative"
            style={{ willChange: "transform" }}
          >
            <MemoPageContent
              page={page}
              fontSize={fitFontSize}
              tajweed={tajweed}
              interactive
              selectedAyah={selectedAyah}
              playingAyah={ayahAudio.playing ? { surah: ayahAudio.playing.surah, ayah: ayahAudio.playing.ayah } : null}
              onRuleClick={setSelectedRule}
              onWordTap={handleWordTap}
              onWordLongPress={handleWordLongPress}
              onAyahTap={handleAyahTap}
              innerRef={innerRef}
            />
            {/* ظل الطية — يشتد مع تقدّم السحب، واتجاهه يُضبط
                عند تغيّر اتجاه السحب (يسارًا للتالية). */}
            <div
              ref={foldRef}
              data-testid="reading-fold"
              className="absolute inset-0 pointer-events-none"
              style={{
                opacity: 0,
                background:
                  "linear-gradient(to right, rgba(0,0,0,0.30), rgba(0,0,0,0) 35%)",
              }}
              aria-hidden
            />
          </div>
          {/* Clearance for the floating page pill / tools button, so the
              last line of the page is never hidden behind them.
              [1.0.83] والشريط السفلي حين يظهر (96px): مساحة أكبر
              تحته، ويُعاد قياس الملاءمة عند ظهوره/اختفائه.
              [1.0.91] لوحة الأدوات السفلية (متواصل + حجم الخط +
              الانتقال للصفحة) عائمة أيضًا: مقاسة 187px، والحشوة
              h-6 كانت تُخفي آخر 128px من الصفحة خلفها نهائيًا
              (probe91: آخر آية تنتهي 128px تحت حافتها حتى مع
              التمرير للنهاية). h-52 (208px) يفسح لها مع هامش.
              وبدون أدوات: h-6 (24px) لا تكفي للأزرار العائمة
              (44px، تصل إلى 60px من الأسفل) — h-20 (80px). */}
          <div className={showTools ? "h-52" : showBottomBar ? "h-28" : "h-20"} aria-hidden />
        </div>
        {/* [1.0.82] تعتيم السطوع فوق الصفحة فقط (بلا تأثير على
            الأشرطة والأزرار). */}
        {brightness < 100 && (
          <div
            className="absolute inset-0 bg-black pointer-events-none z-10"
            style={{ opacity: ((100 - brightness) / 100) * 0.55 }}
            aria-hidden
          />
        )}
      </div>

      {/* [1.0.82] تنبيه ربع الحزب — حبّة داكنة مثل الفيديو.
          [1.0.92] كانت أعلى الصفحة في المنتصف (top-3) فتغطي أول
          سطر حين تكون الأدوات مغلقة، وتغطي الشريط العلوي حين
          تكون مفتوحة — «غير واضحة فوق». بأمره: إلى اليمين أسفل
          الشاشة (bottom-28 right-4): فوق الشريط السفلي بـ16px
          وفوق آخر سطر بـ32px، ولا تغطي نصًا ولا زرًا أبدًا. */}
      {quarterToast && (
        <div className="absolute bottom-28 right-4 z-20 bg-black/70 text-white px-3 py-1 rounded-full text-xs whitespace-nowrap pointer-events-none">
          {quarterToast}
        </div>
      )}

      {/* [1.0.82] رسالة معلومات صغيرة (حفظ علامة وغيرها).
          [1.0.85] كانت bottom-16 وz-20 فتختفي خلف الشريط السفلي
          (96px وz-105) حين يكون مفتوحًا — فيضغط «حفظ علامة» ولا
          يرى شيئًا فيظن الزر لا يعمل. حين يظهر الشريط ترتفع فوقه. */}
      {infoToast && (
        <div className={`absolute left-1/2 -translate-x-1/2 bg-foreground text-background px-3 py-1.5 rounded-full text-xs whitespace-nowrap shadow-md pointer-events-none ${showBottomBar ? "bottom-28 z-[110]" : "bottom-16 z-20"}`}>
          {infoToast}
        </div>
      )}

      {/* [1.0.116] Tap-ayah playing pill — the stop button while an
          ayah plays (also in the bottom icon bar). */}
      {ayahAudio.playing && (
        <div
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-red-600 text-white px-3 py-1.5 rounded-full text-xs whitespace-nowrap shadow-md"
          data-testid="reading-ayah-playing"
        >
          <span>
            جارٍ تشغيل الآية ﴿{toArabicNum(ayahAudio.playing.ayah)}﴾
            {ayahAudio.playing.timed ? "" : " — موضع تقريبي"}
          </span>
          <button
            onClick={() => ayahAudio.stop()}
            className="flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full"
            aria-label="إيقاف صوت الآية"
          >
            <Square className="w-3 h-3" />
            إيقاف
          </button>
        </div>
      )}

      {/* Page pill — always visible, never blocks taps (hidden while
          the bottom bar is shown — the bar is the interface then). */}
      {!showTools && !showBottomBar && (
        <div
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#01493e]/90 backdrop-blur border border-[#d9a92c]/60 px-3 py-1.5 rounded-full text-xs text-white/90 shadow-md pointer-events-none whitespace-nowrap"
          data-testid="reading-page-pill"
        >
          مصحف الجماهيرية • صفحة <bdi dir="ltr" className="tabular-nums">{page} / {JAMAHIRIYA_TOTAL_PAGES}</bdi>
          {startSurah ? ` • سورة ${startSurah.name}` : ""}
        </div>
      )}

      {/* Floating tools button — only while the tools and the bar are hidden */}
      {!showTools && !showBottomBar && (
        <button
          onClick={() => setShowTools(true)}
          className="absolute bottom-4 left-4 w-11 h-11 rounded-full bg-[#01493e]/90 backdrop-blur border border-[#d9a92c]/60 text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
          aria-label="إظهار أدوات القراءة"
          title="أدوات القراءة"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      )}

      {/* [1.0.82] زر إظهار شريط الأيقونات — أسفل اليمين (مثل
          التطبيق المرجعي: الأيقونات تظهر وتختفي بضغطة). */}
      {!showTools && !showBottomBar && (
        <button
          onClick={() => setShowBottomBar(true)}
          className="absolute bottom-4 right-4 w-11 h-11 rounded-full bg-[#01493e]/90 backdrop-blur border border-[#d9a92c]/60 text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
          aria-label="إظهار شريط الأيقونات"
          title="شريط الأيقونات"
        >
          <PanelBottom className="w-5 h-5" />
        </button>
      )}

      {/* Tools overlay */}
      {showTools && (
        <div data-testid="reading-tools">
          <div ref={toolsTopRef} className="absolute inset-x-0 top-0 bg-[#01493e]/95 backdrop-blur border-b-2 border-[#d9a92c] text-white shadow-lg">
            {/* [1.0.107] pt-5 بدل py-3: الشريط كان ملاصقاً للحافة العليا
                (العنوان على بعد ~16px فقط) فطلب المستخدم إنزاله تحت
                قليلاً — +8px من الأعلى مع بقاء الحشوة السفلية كما هي،
                فينزل الشريط كاملاً؛ والحشوة المقيسة تتكيف تلقائياً
                (ResizeObserver يقيس ارتفاع الشريط + 16px). */}
            <div className="px-4 pt-5 pb-3 flex items-center gap-2">
              <button
                onClick={() =>
                  navigate(
                    `/mushaf/${firstPageAyah ? getPageOfAyah(firstPageAyah.surah, firstPageAyah.ayah.numberInSurah) : 1}`
                  )
                }
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
                aria-label="العودة إلى المصحف"
                title="العودة إلى المصحف المدني (٦٠٤)"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
              <span className="font-arabic text-lg font-bold text-white flex-1 whitespace-nowrap">وضع القراءة</span>
              {/* [1.0.106] حُذفت حبّة رقم الصفحة من الشريط العلوي: كانت
                  تجعل الصف ~455px فيتجاوز 360px فيلتف العنوان سطرين.
                  الرقم ما زال ظاهراً في الشريط السفلي (أدوات ظاهرة)
                  والحبّة العائمة (أدوات مخفية). */}
              <button
                onClick={toggleTajweed}
                className={`p-2 rounded-full hover:bg-white/15 transition-colors ${tajweed ? "bg-white/20 text-[#F2CE6B]" : ""}`}
                aria-label="تفعيل تلوين التجويد أو إيقافه"
                title="تلوين التجويد"
              >
                <Palette className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowIndex(true)}
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
                aria-label="فهرس السور"
                title="فهرس السور"
              >
                <List className="w-4 h-4" />
              </button>
              <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-white/15 transition-colors" aria-label="تبديل الوضع الليلي">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setShowTools(false)}
                className="p-2 rounded-full hover:bg-white/15 transition-colors"
                aria-label="إخفاء الأدوات"
                title="إخفاء الأدوات"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {tajweed && (
              <div className="px-4 pt-2 pb-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span className="text-xs text-white/85">أحكام التجويد — اضغط أي حرف ملوّن لشرح حكمه:</span>
                {TAJWEED_LEGEND.map((item) => (
                  <span key={item.label} className="flex items-center gap-1 text-xs">
                    <span className={`w-2.5 h-2.5 rounded-full bg-current ${item.className}`} />
                    <span className={item.className}>{item.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-[#01493e]/95 backdrop-blur border-t-2 border-[#d9a92c] text-white px-4 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              {/* [1.0.80] لا أزرار لتقليب الصفحات — التقليب باليد فقط. */}
              <span className="text-xs text-white/85 text-center flex-1">
                اضغط رقم الآية ﴿﴾ لتشغيل صوتها (واضغطه مجددًا للإيقاف)، وعلى أي كلمة لمعانيها وجذرها والتفسير
              </span>
              <span className="text-sm text-white bg-white/15 border border-white/25 px-3 py-1.5 rounded-full whitespace-nowrap">
                صفحة <bdi dir="ltr" className="tabular-nums">{page} / {JAMAHIRIYA_TOTAL_PAGES}</bdi>
              </span>
            </div>
            {/* [1.0.81] تكبير/تصغير الخط — يدوي (١٥–٣٦) أو تلقائي
                (ملاءمة الصفحة كاملة). */}
            <div className="mt-3 flex items-center justify-center gap-2">
              <span className="text-sm text-white/85">حجم الخط</span>
              <button
                onClick={() => bumpFont(-2)}
                className="w-9 h-9 rounded-full bg-white/15 border border-white/25 text-white text-lg leading-none active:scale-95 transition-transform"
                aria-label="تصغير الخط"
                title="تصغير الخط"
              >
                −
              </button>
              <span className="text-sm min-w-14 text-center" aria-live="polite">
                {manualFont > 0 ? toArabicNum(manualFont) : "تلقائي"}
              </span>
              <button
                onClick={() => bumpFont(2)}
                className="w-9 h-9 rounded-full bg-white/15 border border-white/25 text-white text-lg leading-none active:scale-95 transition-transform"
                aria-label="تكبير الخط"
                title="تكبير الخط"
              >
                +
              </button>
              {manualFont > 0 && (
                <button
                  onClick={() => setManualFont(0)}
                  className="px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-white text-xs active:scale-95 transition-transform"
                >
                  تلقائي
                </button>
              )}
            </div>
            <form
              className="mt-3 flex items-center justify-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const p = parseInt(jump.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString()), 10);
                if (!isNaN(p)) goTo(p);
                setJump("");
              }}
            >
              <input
                value={jump}
                onChange={(e) => setJump(e.target.value.replace(/[^0-9٠-٩]/g, ""))}
                inputMode="numeric"
                placeholder="رقم الصفحة (من ١ إلى ٦٠٢)"
                aria-label="رقم الصفحة"
                className="w-44 px-3 py-2 rounded-xl bg-white text-emerald-950 border border-white/40 text-sm text-center placeholder:text-emerald-900/50"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors"
              >
                اذهب
              </button>
            </form>
          </div>
        </div>
      )}

      {/* [1.0.82] شريط الأيقونات السفلي — بصفّين مثل التطبيق
          المرجعي: الصف الأول (علامة/سطوع/إخفاء)، والثاني
          (أحزاب/سور/تفسير/حول/بحث). يغطي أسفل الصفحة وهو ظاهر،
          ويختفي من زر «إخفاء» فيعيده زر أسفل اليمين. */}
      {showBottomBar && (
        <div
          className="absolute inset-x-0 bottom-0 h-24 z-[105] bg-background/95 backdrop-blur border-t border-border flex flex-col"
          data-testid="reading-bottom-bar"
        >
          <div className="flex-1 flex items-stretch">
            <BarButton
              icon={<BookmarkCheck className="w-5 h-5" />}
              label="انتقال للعلامة"
              onClick={goBookmark}
              disabled={!bookmarkPage}
              testId="reading-goto-bookmark"
            />
            <BarButton
              icon={<Bookmark className="w-5 h-5" />}
              label="حفظ علامة"
              onClick={saveBookmark}
              testId="reading-save-bookmark"
            />
            <BarButton
              icon={<Sun className="w-5 h-5" />}
              label="سطوع"
              onClick={() => setShowBrightness((v) => !v)}
              active={showBrightness}
              testId="reading-brightness-btn"
            />
            {/* (1.0.134) Working play/stop: play starts the page's first
                ayah, stop (red) ends the playing ayah. Was a permanently
                disabled stop with no play at all. */}
            {ayahAudio.playing ? (
              <BarButton
                icon={<Square className="w-5 h-5" />}
                label="إيقاف الصوت"
                onClick={() => ayahAudio.stop()}
                danger
                testId="reading-stop-ayah"
              />
            ) : (
              <BarButton
                icon={<Play className="w-5 h-5" />}
                label="تشغيل الصفحة"
                onClick={() => {
                  if (firstPageAyah) handleAyahTap(firstPageAyah.surah, firstPageAyah.ayah.numberInSurah);
                }}
                testId="reading-play-page"
              />
            )}
            <BarButton
              icon={<ChevronDown className="w-5 h-5" />}
              label="إخفاء"
              onClick={() => setShowBottomBar(false)}
              testId="reading-hide-bar"
            />
          </div>
          <div className="flex-1 flex items-stretch border-t border-border/60">
            <BarButton
              icon={<LayoutGrid className="w-5 h-5" />}
              label="الأحزاب"
              onClick={() => setShowHizb(true)}
              testId="reading-hizb-btn"
            />
            <BarButton
              icon={<List className="w-5 h-5" />}
              label="السور"
              onClick={() => setShowIndex(true)}
              testId="reading-surah-btn"
            />
            <BarButton
              icon={<BookOpen className="w-5 h-5" />}
              label="التفسير"
              onClick={openPageTafsir}
              testId="reading-tafsir-btn"
            />
            <BarButton
              icon={<Info className="w-5 h-5" />}
              label="حول التطبيق"
              onClick={() => setShowAbout(true)}
              testId="reading-about-btn"
            />
            <BarButton
              icon={<Search className="w-5 h-5" />}
              label="بحث"
              onClick={() => navigate("/search")}
              testId="reading-search-btn"
            />
          </div>
        </div>
      )}

      {/* [1.0.82] نافذة السطوع فوق الشريط. */}
      {showBrightness && showBottomBar && (
        <div
          className="absolute bottom-28 right-3 z-[106] bg-card border border-border rounded-xl shadow-lg p-3 w-56"
          data-testid="reading-brightness"
        >
          <div className="flex items-center gap-2 text-sm">
            <Sun className="w-4 h-4 text-primary" />
            <span className="flex-1">سطوع الصفحة</span>
            <span className="text-xs text-muted-foreground">{brightness}٪</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={brightness}
            onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
            className="w-full mt-2"
            aria-label="سطوع الصفحة"
          />
          <button
            onClick={() => setShowBrightness(false)}
            className="mt-1 text-xs text-muted-foreground"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* [1.0.82] حول التطبيق. */}
      {showAbout && (
        <div
          className="absolute inset-0 z-[130] bg-black/50 flex items-center justify-center p-6"
          onClick={() => setShowAbout(false)}
          data-testid="reading-about"
        >
          <div
            className="bg-card border border-border rounded-2xl p-5 max-w-xs w-full text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-arabic text-2xl text-primary">ترتيل ليبيا</div>
            <div className="text-sm text-muted-foreground mt-1">
              الإصدار {CURRENT_VERSION_NAME}
            </div>
            <p className="text-sm mt-3 leading-relaxed">
              مصحف الجماهيرية — ٦٠٢ صفحة بالترقيم المطبوع، ٧ قرّاء برواية قالون
              عن نافع، اضغط رقم الآية لتشغيل صوتها، تفسير ومعاني الكلمات وأحكام
              التجويد، ويعمل دون إنترنت إلا عند تحميل الصوت.
            </p>
            <button
              onClick={() => setShowAbout(false)}
              className="mt-4 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* [1.0.82] قائمة الأحزاب — القفز إلى أول صفحة الحزب. */}
      {showHizb && (
        <HizbSheet
          onClose={() => setShowHizb(false)}
          pageForAyah={getJamahiriyaPageOfAyah}
          onSelectPage={(p) => {
            setShowHizb(false);
            setShowTools(false);
            goTo(p);
          }}
        />
      )}

      {/* [1.0.81] فهرس السور — بحث سريع والقفز لأول صفحة السورة. */}
      {showIndex && (
        <SurahIndexSheet
          onClose={() => setShowIndex(false)}
          pageForSurah={getJamahiriyaSurahStartPage}
          onSelectPage={(p) => {
            setShowIndex(false);
            setShowTools(false);
            goTo(p);
          }}
        />
      )}

      {/* شرح حكم التجويد المضغوط عليه */}
      <TajweedRuleSheet rule={selectedRule} onClose={() => setSelectedRule(null)} />
      {/* Word sheet for a tapped or long-pressed word [1.0.80, 1.0.115]
          — with ayah actions (tafsir / favourite / share / copy). */}
      {wordSheet && (
        <WordSheet
          surahNumber={wordSheet.surahNumber}
          ayahNumber={wordSheet.ayahNumber}
          wordIndex={wordSheet.wordIndex}
          wordText={wordSheet.wordText}
          onClose={() => setWordSheet(null)}
          onNavigateAyah={(sn, an) => {
            setWordSheet(null);
            navigate(`/surah/${sn}?ayah=${an}`);
          }}
          actions={{
            isFav: isFavourite(wordSheet.surahNumber, wordSheet.ayahNumber),
            onToggleFavourite: () => toggleFavourite(wordSheet.surahNumber, wordSheet.ayahNumber),
            onTafsir: () => {
              setWordSheet(null);
              setTafsirTarget({ surah: wordSheet.surahNumber, ayah: wordSheet.ayahNumber });
            },
            onShare: () => {
              setWordSheet(null);
              setShareTarget({ surah: wordSheet.surahNumber, ayah: wordSheet.ayahNumber });
            },
            onCopy: () => handleCopyAyah(wordSheet.surahNumber, wordSheet.ayahNumber),
            copied: copiedAyah === wordSheet.ayahNumber,
            onClose: exitAyahMode,
          }}
        />
      )}
      {/* Tafsir sheet for the selected ayah */}
      {tafsirTarget && (
        <TafsirSheet
          surahNumber={tafsirTarget.surah}
          ayahNumber={tafsirTarget.ayah}
          onClose={() => setTafsirTarget(null)}
        />
      )}
      {/* Share preview sheet for the selected ayah */}
      {sharePreviewData && (
        <SharePreviewSheet ayah={sharePreviewData} onClose={() => setShareTarget(null)} />
      )}
    </div>
  );
}
