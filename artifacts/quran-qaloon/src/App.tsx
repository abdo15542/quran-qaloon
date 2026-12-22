import { useState, useEffect, useLayoutEffect, lazy, Suspense, type ComponentType } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OfflineProvider } from "@/context/OfflineContext";
import Home from "@/pages/Home";

// تحميل صفحة منفصلة مع إعادة محاولة عند فشل جلب الحزمة (1.0.127):
// فشل واحد كان يترك صفحة فارغة بلا أي واجهة خطأ.
function lazyRetry<T extends { default: ComponentType<any> }>(
  factory: () => Promise<T>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch {
      await new Promise((r) => setTimeout(r, 600));
      return factory();
    }
  });
}

const SurahListPage = lazyRetry(() => import("@/pages/SurahListPage"));
const SurahPlayer = lazyRetry(() => import("@/pages/SurahPlayer"));
const Athkar = lazyRetry(() => import("@/pages/Athkar"));
const AthkarDetail = lazyRetry(() => import("@/pages/AthkarDetail"));
const SearchPage = lazyRetry(() => import("@/pages/SearchPage"));
const DownloadsPage = lazyRetry(() => import("@/pages/DownloadsPage"));
const TasbeehPage = lazyRetry(() => import("@/pages/TasbeehPage"));
const DuasPage = lazyRetry(() => import("@/pages/DuasPage"));
const RecitersList = lazyRetry(() => import("@/pages/RecitersList"));
const FavouritesPage = lazyRetry(() => import("@/pages/FavouritesPage"));
const JuzPage = lazyRetry(() => import("@/pages/JuzPage"));
const HizbPage = lazyRetry(() => import("@/pages/HizbPage"));
const MushafPage = lazyRetry(() => import("@/pages/MushafPage"));
const ReadingMode = lazyRetry(() => import("@/pages/ReadingMode"));
const WirdPage = lazyRetry(() => import("@/pages/WirdPage"));
const PrayerTimesPage = lazyRetry(() => import("@/pages/PrayerTimesPage"));
const StatsPage = lazyRetry(() => import("@/pages/StatsPage"));
const QiblaPage = lazyRetry(() => import("@/pages/QiblaPage"));
const AsmaAlHusnaPage = lazyRetry(() => import("@/pages/AsmaAlHusnaPage"));
const HifzPage = lazyRetry(() => import("@/pages/HifzPage"));
const AnalyticsPage = lazyRetry(() => import("@/pages/AnalyticsPage"));
const MutashabihatPage = lazyRetry(() => import("@/pages/MutashabihatPage"));
const TopicMapPage = lazyRetry(() => import("@/pages/TopicMapPage"));
const HifzTrainerPage = lazyRetry(() => import("@/pages/HifzTrainerPage"));
const CompareTafsirPage = lazyRetry(() => import("@/pages/CompareTafsirPage"));
const ProphetStoriesPage = lazyRetry(() => import("@/pages/ProphetStoriesPage"));
const DeepStatsPage = lazyRetry(() => import("@/pages/DeepStatsPage"));
const HifzPlanPage = lazyRetry(() => import("@/pages/HifzPlanPage"));
const HifzChallengePage = lazyRetry(() => import("@/pages/HifzChallengePage"));
const RuqyahPage = lazyRetry(() => import("@/pages/RuqyahPage"));
const TajweedLessonsPage = lazyRetry(() => import("@/pages/TajweedLessonsPage"));
const HijriCalendarPage = lazyRetry(() => import("@/pages/HijriCalendarPage"));
const KidsModePage = lazyRetry(() => import("@/pages/KidsModePage"));
const ReciterComparePage = lazyRetry(() => import("@/pages/ReciterComparePage"));
const WritingTestPage = lazyRetry(() => import("@/pages/WritingTestPage"));
const FadaelPage = lazyRetry(() => import("@/pages/FadaelPage"));
const MakharijPage = lazyRetry(() => import("@/pages/MakharijPage"));
const MonthlyPrayerPage = lazyRetry(() => import("@/pages/MonthlyPrayerPage"));
const TafsirSearchPage = lazyRetry(() => import("@/pages/TafsirSearchPage"));
const PlaylistsPage = lazyRetry(() => import("@/pages/PlaylistsPage"));
const TajweedDrillsPage = lazyRetry(() => import("@/pages/TajweedDrillsPage"));
const RevelationOrderPage = lazyRetry(() => import("@/pages/RevelationOrderPage"));
const KhatmaHistoryPage = lazyRetry(() => import("@/pages/KhatmaHistoryPage"));
const WaqfGuidePage = lazyRetry(() => import("@/pages/WaqfGuidePage"));
import NotFound from "@/pages/not-found";
import BottomNav from "@/components/BottomNav";
import { refreshLocationIfStale, ensurePrayerRemindersScheduled } from "@/data/prayer-times";
import { getThemeMode, setThemeMode, resolveDark, type ThemeMode } from "@/lib/theme";
import { checkForUpdate } from "@/lib/appUpdate";

const queryClient = new QueryClient();


// بديل تحميل الصفحات المنفصلة: شاشة هادئة بلون الخلفية مع مؤشر
// زمردي صغير — تظهر لجزء من الثانية فقط لأن الحزم داخل التطبيق.
function PageFallback() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3" aria-label="جارٍ التحميل">
      <div className="w-10 h-10 rounded-full border-[3px] border-emerald-700/20 border-t-emerald-700 animate-spin" />
      <div className="text-sm font-bold text-muted-foreground">جارٍ التحميل…</div>
    </div>
  );
}

function AppRoutes() {
  // المظهر (1.0.131): تلقائي افتراضيًا — نهاري من الشروق إلى المغرب
  // وليلي فيما عداه بموقع المستخدم — أو نهاري/ليلي ثابت باختياره من
  // قائمة الثلاث شرطات. ينقلب حيًّا عند عبور الحد والتطبيق مفتوح،
  // وعند العودة إليه من الخلفية.
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getThemeMode());
  const [darkMode, setDarkMode] = useState<boolean>(() => resolveDark(getThemeMode()));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const apply = () => setDarkMode(resolveDark(themeMode));
    apply();
    const t = window.setInterval(apply, 30000);
    const onVisible = () => {
      if (!document.hidden) apply();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [themeMode]);

  const changeThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    setThemeModeState(mode);
    setDarkMode(resolveDark(mode));
  };

  // زر الشمس/القمر في الصفحات: اختيار يدوي صريح يثبّت الوضع المقابل.
  const toggleDarkMode = () => changeThemeMode(darkMode ? "light" : "dark");

  // فحص التحديثات: عند كل فتح وعودة، صامت وحدّ تكراره ٢٠ ثانية (1.0.133)؛
  // إن وُجد أحدث ظهر في شريط الإعلانات أعلى الرئيسية.
  useEffect(() => {
    const idle = (window as any).requestIdleCallback as
      | ((cb: () => void, opts?: { timeout: number }) => number)
      | undefined;
    const run = () => { void checkForUpdate(); };
    if (idle) idle(run, { timeout: 5000 });
    else window.setTimeout(run, 3000);
    // وأثناء الاستخدام (1.0.133 بطلب المستخدم «يتحقق فوري»): فحص كل ٣٠ ثانية
    // ما دام التطبيق في المقدمة، فيظهر إشعار التحديث فور وصوله دون
    // انتظار إعادة الفتح. صامت تمامًا، وطلب صغير واحد كل مرة.
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkForUpdate();
    }, 30 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  // On every route change, return to the top of the page — the app is a
  // SPA and the scroll position otherwise carries over (opening a surah
  // from a scrolled Home opened the player mid-page). Deep links with
  // ?ayah= are skipped: the player scrolls the target ayah into view
  // itself, and a parent scroll-to-top would override it.
  const [location] = useLocation();
  // نحن من يدير موضع التمرير: منع استعادة المتصفح التلقائية التي
  // كانت تُعيد الرئيسية منتصف الصفحة عند الرجوع إليها (1.0.127).
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);
  useLayoutEffect(() => {
    // الرئيسية تفتح دائمًا من الأعلى، وأي صفحة بلا ?ayah= كذلك.
    // روابط ?ayah= يمرّرها المشغّل بنفسه إلى الآية المطلوبة.
    if (location !== "/" && window.location.search.includes("ayah=")) return;
    window.scrollTo(0, 0);
    const raf = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    return () => window.cancelAnimationFrame(raf);
  }, [location]);

  // A long-press on a card link must not show the WebView's link-preview
  // tooltip with the raw internal URL — the cards are navigation, not
  // links to copy. Suppress the context menu on links only; long-press
  // text selection elsewhere still works.
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a")) e.preventDefault();
    };
    document.addEventListener("contextmenu", onContextMenu);
    return () => document.removeEventListener("contextmenu", onContextMenu);
  }, []);

  // زر الرجوع في أندرويد (1.0.79): افتراضيًا يخرج كاباسيتور من التطبيق
  // عند كل ضغطة رجوع — حتى داخل الصفحات — لأن لا مستمع backButton
  // مسجّل. نسجّل مستمعًا واحدًا هنا: في الرئيسية يخرج من التطبيق،
  // وفي أي صفحة أخرى يعود للصفحة السابقة في السجل، وإن لم يكن هناك
  // سجل (رابط عميق مباشر) يعود للرئيسية بدل الخروج. على الويب لا يوجد
  // زر رجوع نظامي فلا يُسجَّل شيء.

// تحميل مسبق خفيف لأكثر الصفحات نقرًا بعد أول رسم (1.0.126):
// الحزم منفصلة الآن، فنجهّز المصحف وفهرس السور والصلاة في وقت
// الخمول حتى يكون أول نقر فوريًا دون إبطاء بدء التشغيل.
useEffect(() => {
  const idle = (window as any).requestIdleCallback as
    | ((cb: () => void, opts?: { timeout: number }) => number)
    | undefined;
  const run = () => {
    // (1.0.134) Heavy routes first: search / compare-tafsir / reading
    // pull the big text+tafsir chunks — prefetching them from home in
    // idle time means first open is not spinner-only for seconds.
    void import("@/pages/SearchPage");
    void import("@/pages/CompareTafsirPage");
    void import("@/pages/ReadingMode");
    void import("@/pages/MushafPage");
    void import("@/pages/TafsirSearchPage");
    void import("@/pages/SurahListPage");
    void import("@/pages/PrayerTimesPage");
    void import("@/pages/Athkar");
    void import("@/pages/TasbeehPage");
    void import("@/pages/DuasPage");
    void import("@/pages/FavouritesPage");
    void import("@/pages/HijriCalendarPage");
    void import("@/pages/RecitersList");
    void import("@/pages/SurahPlayer");
  };
  if (idle) idle(run, { timeout: 1500 });
  else window.setTimeout(run, 800);
}, []);

  const [, navigate] = useLocation();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: PluginListenerHandle | null = null;
    CapacitorApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else if (window.location.pathname !== "/") {
        navigate("/");
      } else {
        void CapacitorApp.exitApp();
      }
    }).then((h) => {
      handle = h;
    });
    // Automatic position refresh on resume (1.0.88): the app may have
    // sat in the background while the user travelled to another city —
    // when it comes back to the foreground, refresh the position (auto
    // mode only, 15-minute throttle inside refreshLocationIfStale), so
    // the times follow without any tap. Home's mount effect covers a
    // fresh launch; this covers a warm resume on any page.
    // The adhan alarms are re-registered on resume too (1.0.102): a
    // reboot wipes AlarmManager alarms, and a warm resume is the first
    // moment the app runs again — healing here means the next prayer
    // already has its alarm, with no tap from the user.
    let resumeHandle: PluginListenerHandle | null = null;
    CapacitorApp.addListener("appStateChange", ({ isActive }) => {
      if (isActive) {
        refreshLocationIfStale().catch(() => {});
        ensurePrayerRemindersScheduled().catch(() => {});
        setDarkMode(resolveDark(getThemeMode()));
        // (1.0.135) عودة للتطبيق — خصوصًا بعد تثبيت تحديث: فحص فوري
        // قسري حتى يختفي إشعار التحديث لحظة الوصول للنسخة الجديدة.
        void checkForUpdate(true);
      }
    }).then((h) => {
      resumeHandle = h;
    });
    return () => {
      void handle?.remove();
      void resumeHandle?.remove();
    };
  }, [navigate]);

  return (
    <>
      <div className={location === "/" ? "pb-2" : "pb-28"}>
        <Suspense fallback={<PageFallback />}>
        <Switch>
          {/* أطفال لا component: تغيير المظهر يعيد رسم App، وبـ component
              تُركَّب الرئيسية من جديد فتُغلق قائمة الثلاث شرطات (1.0.131). */}
          <Route path="/">
            {() => <Home darkMode={darkMode} toggleDarkMode={toggleDarkMode} themeMode={themeMode} onThemeModeChange={changeThemeMode} />}
          </Route>
          <Route path="/surahs" component={() => <SurahListPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/surah/:number">
            {(params) => {
              const num = parseInt(params.number, 10);
              if (isNaN(num) || num < 1 || num > 114) return <NotFound />;
              return <SurahPlayer surahNumber={num} darkMode={darkMode} toggleDarkMode={toggleDarkMode} />;
            }}
          </Route>
          <Route path="/athkar" component={() => <Athkar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/athkar/:id">
            {(params) => <AthkarDetail categoryId={params.id} darkMode={darkMode} toggleDarkMode={toggleDarkMode} />}
          </Route>
          <Route path="/search" component={() => <SearchPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/downloads" component={() => <DownloadsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/tasbeeh" component={() => <TasbeehPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/duas" component={() => <DuasPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/reciters" component={() => <RecitersList darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/favourites" component={() => <FavouritesPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/juz" component={() => <JuzPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/hizb" component={() => <HizbPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/mushaf" component={() => <MushafPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/mushaf/:page" component={() => <MushafPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/reading">
            <ReadingMode darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
          </Route>
          <Route path="/reading/:page">
            <ReadingMode darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
          </Route>
          <Route path="/wird" component={() => <WirdPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/prayer-times" component={() => <PrayerTimesPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/stats" component={() => <StatsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/qibla" component={() => <QiblaPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/asma" component={() => <AsmaAlHusnaPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/hifz" component={() => <HifzPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/analytics" component={() => <AnalyticsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          {/* [1.0.114] المميزات الأعمق الست */}
          <Route path="/mutashabihat" component={() => <MutashabihatPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/topic-map" component={() => <TopicMapPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/hifz-trainer" component={() => <HifzTrainerPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/compare-tafsir" component={() => <CompareTafsirPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/compare-tafsir/:surah/:ayah">
            {(params) => {
              const s = parseInt(params.surah, 10);
              const a = parseInt(params.ayah, 10);
              if (isNaN(s) || s < 1 || s > 114 || isNaN(a) || a < 1) return <NotFound />;
              return <CompareTafsirPage surahNumber={s} ayahNumber={a} darkMode={darkMode} toggleDarkMode={toggleDarkMode} />;
            }}
          </Route>
          <Route path="/prophets" component={() => <ProphetStoriesPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/deep-stats" component={() => <DeepStatsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          {/* [1.0.120] المميزات الست الجديدة */}
          <Route path="/hifz-plan" component={() => <HifzPlanPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/hifz-challenge" component={() => <HifzChallengePage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/ruqyah" component={() => <RuqyahPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/tajweed-lessons" component={() => <TajweedLessonsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/hijri-calendar" component={() => <HijriCalendarPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/kids" component={() => <KidsModePage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          {/* [1.0.121] المميزات الست الجديدة */}
          <Route path="/reciter-compare" component={() => <ReciterComparePage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/writing-test" component={() => <WritingTestPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/fadael" component={() => <FadaelPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/makharij" component={() => <MakharijPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/monthly-prayer" component={() => <MonthlyPrayerPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          {/* [1.0.122] المميزات الست الجديدة */}
          <Route path="/tafsir-search" component={() => <TafsirSearchPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/playlists" component={() => <PlaylistsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/tajweed-drills" component={() => <TajweedDrillsPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/revelation-order" component={() => <RevelationOrderPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/khatma-history" component={() => <KhatmaHistoryPage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route path="/waqf-guide" component={() => <WaqfGuidePage darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
          <Route component={NotFound} />
        </Switch>
        </Suspense>
      </div>
      <BottomNav />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <OfflineProvider>
        {/* NOTE: do NOT pass base={BASE_URL} here. Vite's base is './' for
            relative asset URLs, but wouter turns base '.' into a "~" prefix
            on every location ("~/" instead of "/"), so NO route ever matched
            and the page rendered blank (only the bottom nav showed).
            The app is served at the root of https://localhost/, so the
            default empty base is correct. */}
        <WouterRouter>
          <AppRoutes />
        </WouterRouter>
      </OfflineProvider>
    </QueryClientProvider>
  );
}
