import { useState, useEffect, lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OfflineProvider } from "@/context/OfflineContext";
import Home from "@/pages/Home";
const SurahListPage = lazy(() => import("@/pages/SurahListPage"));
const SurahPlayer = lazy(() => import("@/pages/SurahPlayer"));
const Athkar = lazy(() => import("@/pages/Athkar"));
const AthkarDetail = lazy(() => import("@/pages/AthkarDetail"));
const SearchPage = lazy(() => import("@/pages/SearchPage"));
const DownloadsPage = lazy(() => import("@/pages/DownloadsPage"));
const TasbeehPage = lazy(() => import("@/pages/TasbeehPage"));
const DuasPage = lazy(() => import("@/pages/DuasPage"));
const RecitersList = lazy(() => import("@/pages/RecitersList"));
const FavouritesPage = lazy(() => import("@/pages/FavouritesPage"));
const JuzPage = lazy(() => import("@/pages/JuzPage"));
const HizbPage = lazy(() => import("@/pages/HizbPage"));
const MushafPage = lazy(() => import("@/pages/MushafPage"));
const ReadingMode = lazy(() => import("@/pages/ReadingMode"));
const WirdPage = lazy(() => import("@/pages/WirdPage"));
const PrayerTimesPage = lazy(() => import("@/pages/PrayerTimesPage"));
const StatsPage = lazy(() => import("@/pages/StatsPage"));
const QiblaPage = lazy(() => import("@/pages/QiblaPage"));
const AsmaAlHusnaPage = lazy(() => import("@/pages/AsmaAlHusnaPage"));
const HifzPage = lazy(() => import("@/pages/HifzPage"));
const AnalyticsPage = lazy(() => import("@/pages/AnalyticsPage"));
const MutashabihatPage = lazy(() => import("@/pages/MutashabihatPage"));
const TopicMapPage = lazy(() => import("@/pages/TopicMapPage"));
const HifzTrainerPage = lazy(() => import("@/pages/HifzTrainerPage"));
const CompareTafsirPage = lazy(() => import("@/pages/CompareTafsirPage"));
const ProphetStoriesPage = lazy(() => import("@/pages/ProphetStoriesPage"));
const DeepStatsPage = lazy(() => import("@/pages/DeepStatsPage"));
const HifzPlanPage = lazy(() => import("@/pages/HifzPlanPage"));
const HifzChallengePage = lazy(() => import("@/pages/HifzChallengePage"));
const RuqyahPage = lazy(() => import("@/pages/RuqyahPage"));
const TajweedLessonsPage = lazy(() => import("@/pages/TajweedLessonsPage"));
const HijriCalendarPage = lazy(() => import("@/pages/HijriCalendarPage"));
const KidsModePage = lazy(() => import("@/pages/KidsModePage"));
const ReciterComparePage = lazy(() => import("@/pages/ReciterComparePage"));
const WritingTestPage = lazy(() => import("@/pages/WritingTestPage"));
const FadaelPage = lazy(() => import("@/pages/FadaelPage"));
const MakharijPage = lazy(() => import("@/pages/MakharijPage"));
const MonthlyPrayerPage = lazy(() => import("@/pages/MonthlyPrayerPage"));
const TafsirSearchPage = lazy(() => import("@/pages/TafsirSearchPage"));
const PlaylistsPage = lazy(() => import("@/pages/PlaylistsPage"));
const TajweedDrillsPage = lazy(() => import("@/pages/TajweedDrillsPage"));
const RevelationOrderPage = lazy(() => import("@/pages/RevelationOrderPage"));
const KhatmaHistoryPage = lazy(() => import("@/pages/KhatmaHistoryPage"));
const WaqfGuidePage = lazy(() => import("@/pages/WaqfGuidePage"));
import NotFound from "@/pages/not-found";
import BottomNav from "@/components/BottomNav";
import { refreshLocationIfStale, ensurePrayerRemindersScheduled } from "@/data/prayer-times";

const queryClient = new QueryClient();


// بديل تحميل الصفحات المنفصلة: شاشة هادئة بلون الخلفية مع مؤشر
// زمردي صغير — تظهر لجزء من الثانية فقط لأن الحزم داخل التطبيق.
function PageFallback() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center" aria-label="جارٍ التحميل">
      <div className="w-10 h-10 rounded-full border-[3px] border-emerald-700/20 border-t-emerald-700 animate-spin" />
    </div>
  );
}

function AppRoutes() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((d) => !d);

  // On every route change, return to the top of the page — the app is a
  // SPA and the scroll position otherwise carries over (opening a surah
  // from a scrolled Home opened the player mid-page). Deep links with
  // ?ayah= are skipped: the player scrolls the target ayah into view
  // itself, and a parent scroll-to-top would override it.
  const [location] = useLocation();
  useEffect(() => {
    if (window.location.search.includes("ayah=")) return;
    window.scrollTo(0, 0);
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
    void import("@/pages/ReadingMode");
    void import("@/pages/SurahListPage");
    void import("@/pages/PrayerTimesPage");
    void import("@/pages/Athkar");
  };
  if (idle) idle(run, { timeout: 4000 });
  else window.setTimeout(run, 2500);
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
          <Route path="/" component={() => <Home darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />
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
