import { useState, useMemo } from "react";
import { Search, BookOpen, Moon, Sun, Info, SearchIcon, CheckCircle2, ArrowRight } from "lucide-react";
import { SURAHS, RECITERS, buildAudioUrl } from "@/data/surahs";
import { useListeningProgress } from "@/hooks/useListeningProgress";
import { useKhatma } from "@/hooks/useKhatma";
import DownloadButton from "@/components/DownloadButton";
import { Link } from "wouter";

interface SurahListProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getSelectedReciter() {
  const reciterId = localStorage.getItem("quran_reciter") ?? "hudhaify-qaloon";
  return (
    RECITERS.find((r) => r.id === reciterId) ??
    RECITERS.find((r) => r.id === "hudhaify-qaloon") ??
    RECITERS[0]
  );
}

/**
 * فهرس السور (1.0.125): شبكة السور والبحث والتصنيف ومتابعة الاستماع،
 * نُقلت من الرئيسية كما هي عندما أُعيد تصميم الرئيسية على هيئة واجهة
 * واحدة (شريط علوي + بطاقة آية + شبكة ٣×٣ + آية اليوم) وبقية الأقسام
 * في قائمة الثلاث شرطات. لا ميزة حُذفت — تغيّر مكانها فقط.
 */
export default function SurahListPage({ darkMode, toggleDarkMode }: SurahListProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "meccan" | "medinan" | "disputed">("all");
  const [showLegend, setShowLegend] = useState(false);

  const { getAllProgress } = useListeningProgress();
  const allProgress = getAllProgress();
  const inProgressSurahs = Object.values(allProgress);

  const { isCompleted } = useKhatma();
  const reciter = getSelectedReciter();

  const filtered = useMemo(() => {
    const searchDigits = search.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
    return SURAHS.filter((s) => {
      const matchesSearch =
        search === "" ||
        s.name.includes(search) ||
        s.englishName.toLowerCase().includes(search.toLowerCase()) ||
        String(s.number).includes(searchDigits);
      const matchesFilter =
        filter === "all" ||
        (filter === "meccan" && s.revelationType === "Meccan") ||
        (filter === "medinan" && s.revelationType === "Medinan") ||
        (filter === "disputed" && s.revelationType === "Disputed");
      return matchesSearch && matchesFilter;
    });
  }, [search, filter]);

  const meccanCount = SURAHS.filter((s) => s.revelationType === "Meccan").length;
  const medinanCount = SURAHS.filter((s) => s.revelationType === "Medinan").length;
  const disputedCount = SURAHS.filter((s) => s.revelationType === "Disputed").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link href="/">
              <button className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:scale-95" title="الرجوع">
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <span className="w-10 h-10 rounded-2xl bg-[#F2CE6B] text-emerald-950 flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <div className="font-bold text-lg text-foreground leading-tight">فهرس السور</div>
              <div className="text-[11px] text-muted-foreground leading-tight">القرآن الكريم برواية قالون</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/search">
              <button className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:scale-95" title="البحث في القرآن">
                <SearchIcon className="w-5 h-5" />
              </button>
            </Link>
            <button onClick={toggleDarkMode} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:scale-95" title={darkMode ? "الوضع النهاري" : "الوضع الليلي"}>
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Resume Listening */}
        {inProgressSurahs.length > 0 && (
          <div className="mb-6 bg-primary/5 border border-primary/20 rounded-3xl p-4">
            <div className="text-sm text-primary font-arabic mb-3 flex items-center gap-2">
              <span>▶</span>
              <span>متابعة الاستماع</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {inProgressSurahs
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 5)
                .map((p) => {
                  const surah = SURAHS.find((s) => s.number === p.surahNumber);
                  if (!surah) return null;
                  const pct = Math.round((p.currentTime / p.duration) * 100);
                  return (
                    <Link key={p.surahNumber} href={`/surah/${p.surahNumber}`}>
                      <div className="bg-card border border-primary/30 rounded-xl px-3 py-2 hover:border-primary/60 transition-colors cursor-pointer min-w-[100px]">
                        <div className="font-arabic text-sm text-primary mb-1">{surah.name}</div>
                        <div className="w-full h-1 bg-muted rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{formatTime(p.currentTime)}</span>
                          <span>{pct}٪</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        )}

        {/* Classification Legend */}
        <div className="card-modern mb-6 overflow-hidden">
          <button
            onClick={() => setShowLegend(!showLegend)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="w-4 h-4 text-primary" />
              <span>تصنيف السور المكية والمدنية</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">مكية {meccanCount}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">مدنية {medinanCount}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">مختلف فيها {disputedCount}</span>
              <svg className={`w-4 h-4 text-muted-foreground transition-transform ${showLegend ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </button>

          {showLegend && (
            <div className="border-t border-border px-4 py-4 text-sm space-y-4 text-right">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-amber-50 dark:bg-amber-950/20 rounded-xl p-3 border border-amber-100 dark:border-amber-900">
                  <div className="font-arabic text-base text-amber-700 dark:text-amber-400 mb-1.5">السور المكية ({meccanCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">نزلت قبل الهجرة النبوية الشريفة. تركز على العقيدة والتوحيد والقصص وأحوال اليوم الآخر.</div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-3 border border-emerald-100 dark:border-emerald-900">
                  <div className="font-arabic text-base text-emerald-700 dark:text-emerald-400 mb-1.5">السور المدنية ({medinanCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">نزلت بعد الهجرة. تتناول التشريعات والأحكام والمعاملات وقضايا المجتمع الإسلامي.</div>
                </div>
                <div className="bg-amber-50 dark:bg-amber-950/20 rounded-xl p-3 border border-amber-100 dark:border-amber-900">
                  <div className="font-arabic text-base text-amber-700 dark:text-amber-400 mb-1.5">مختلف فيها ({disputedCount} سورة)</div>
                  <div className="text-xs text-muted-foreground leading-relaxed">اختلف العلماء في تصنيفها مكيةً أو مدنية.</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="ابحث عن سورة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-full pr-10 pl-4 py-3.5 text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2">
            {(["all", "meccan", "medinan", "disputed"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2 py-2.5 rounded-2xl text-[13px] font-bold whitespace-nowrap transition-colors flex-1 sm:flex-none ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border hover:bg-muted text-foreground"
                }`}
              >
                {f === "all" ? "الكل" : f === "meccan" ? "مكية" : f === "medinan" ? "مدنية" : "مختلف فيها"}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted-foreground mb-4">{filtered.length} سورة</div>

        {/* Surah Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map((surah) => {
            const progress = allProgress[surah.number];
            const pct = progress ? Math.round((progress.currentTime / progress.duration) * 100) : 0;
            const done = isCompleted(surah.number);
            const audioUrl = buildAudioUrl(reciter, surah.number);

            return (
              <div key={surah.number} className="relative group">
                <Link href={`/surah/${surah.number}`}>
                  <div className={`surah-card card-modern p-4 cursor-pointer hover:shadow-md relative overflow-hidden ${
                    done
                      ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/10"
                      : "border-border hover:border-primary/50"
                  }`}>
                    {progress && !done && (
                      <div
                        className="absolute bottom-0 left-0 h-0.5 bg-primary/50"
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    {done && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-400/60" />
                    )}

                    <div className="flex items-start justify-between mb-2">
                      <span className={`text-sm font-bold rounded-full w-8 h-8 flex items-center justify-center font-sans flex-shrink-0 ${
                        done
                          ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-primary text-primary-foreground shadow-sm"
                      }`}>
                        {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : surah.number}
                      </span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        surah.revelationType === "Meccan"
                          ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                          : surah.revelationType === "Medinan"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      }`}>
                        {surah.revelationType === "Meccan" ? "مكية" : surah.revelationType === "Medinan" ? "مدنية" : "مختلف فيها"}
                      </span>
                    </div>

                    <div className={`surah-name mb-1 text-center transition-colors ${
                      done
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-foreground group-hover:text-primary"
                    }`}>
                      {surah.name}
                    </div>

                    <div className="text-center">
                      {done ? (
                        <div className="text-xs text-emerald-600 dark:text-emerald-400">✓ مكتملة</div>
                      ) : progress ? (
                        <div className="text-xs text-primary">{pct}٪ مكتمل</div>
                      ) : (
                        <div className="text-xs text-muted-foreground">{surah.numberOfAyahs} آية</div>
                      )}
                    </div>
                  </div>
                </Link>

                <div className="absolute bottom-2 left-2 z-10">
                  <DownloadButton
                    surahNumber={surah.number}
                    surahName={surah.name}
                    reciterId={reciter.id}
                    reciterName={reciter.name}
                    audioUrl={audioUrl}
                    compact
                  />
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <div className="text-4xl mb-3">✦</div>
            <div>لا توجد نتائج للبحث "{search}"</div>
          </div>
        )}
      </div>

      <footer className="text-center py-6 text-xs text-muted-foreground border-t border-border mt-8">
        <div>رواية قالون عن نافع — القرآن الكريم</div>
        <div className="mt-1 text-muted-foreground/60">مصدر الصوت: موقع القرآن الكريم</div>
      </footer>
    </div>
  );
}
