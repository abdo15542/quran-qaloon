// بحث داخل التفسير — بحث في نصّي تفسير الميسر وتفسير الجلالين المضمّنين.
// كل النصوص من ملفات البيانات المضمّنة (لا نصوص مكتوبة يدويًا، لا شبكة،
// لا ذكاء اصطناعي، رواية قالون فقط — التفسيران مرتّبان على نفس ترقيم
// الآيات الستة آلاف والمئتين والست والثلاثين المشترك بين قالون وحفص).
// المطابقة غير حساسة للتشكيل: تستعمل normalizeArabic نفسها التي يستعملها
// بحث القرآن (SearchPage)، مع cleanSearchQuery للاستعلام.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, BookOpen, ChevronLeft, Loader2, Moon, Search, Sun } from "lucide-react";
import { SURAHS } from "@/data/surahs";
import { getAyah, normalizeArabic, cleanSearchQuery } from "@/data/quran-text";
import { getTafsir, TAFSIR_EDITION_NAME } from "@/data/tafsir-muyassar";
import { getTafsirJalalayn, TAFSIR_JALALAYN_EDITION_NAME } from "@/data/tafsir-jalalayn";

type TafsirSourceId = "muyassar" | "jalalayn";
export type TafsirSourceFilter = TafsirSourceId | "all";

export interface SnippetSegment {
  text: string;
  matched: boolean;
}

export interface TafsirHit {
  surahNumber: number;
  ayahNumber: number;
  source: TafsirSourceId;
  text: string;
  occurrences: number;
  snippet: SnippetSegment[] | null;
}

export interface TafsirSearchOutcome {
  hits: TafsirHit[];
  total: number;
  muyassarCount: number;
  jalalaynCount: number;
}

interface TafsirSearchPageProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

// كلمات مقترحة — كلمات عامة مفردة، لا نصوص آيات ولا عبارات تفسير.
const SUGGESTIONS = ["الرحمة", "الصلاة", "الصبر", "الجنة", "التقوى"];

const PAGE_SIZE = 50;
const MAX_RESULTS = 300;
const SNIPPET_BEFORE_WORDS = 8;
const SNIPPET_AFTER_WORDS = 14;

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

// ---- التطبيع المُخزَّن مؤقتًا ----
// مدخل واحد لكل آية في كل مصدر: كلمات النص الأصلية، ونفس الكلمات بعد
// التطبيع موصولة بمسافة واحدة. التطبيع كلمةً كلمةً يطابق تطبيع النص
// كاملًا هنا (إصلاحات normalizeArabic تعمل داخل الكلمة الواحدة، وأي
// إصلاح بحدود كلمات يعمل على الكلمة المنفردة أيضًا)، فيبقى ترتيب
// الكلمات مطابقًا تمامًا بين الأصل والمُطبَّع — وهذا ما يجعل إبراز
// الكلمات المطابقة في المقتطف يقع على الكلمات الأصلية الصحيحة.
// الكلمات التي تُطبَّع إلى فراغ (علامة وقف منفردة) تُحذف من القائمتين
// معًا فلا تُزيح ما بعدها — نفس نهج highlightSegments في quran-text.
export interface NormEntry {
  origWords: string[];
  normJoined: string;
}

const normCache: Record<TafsirSourceId, NormEntry[][] | null> = {
  muyassar: null,
  jalalayn: null,
};

function getNormCache(source: TafsirSourceId): NormEntry[][] {
  const cached = normCache[source];
  if (cached) return cached;
  const getter = source === "muyassar" ? getTafsir : getTafsirJalalayn;
  const table: NormEntry[][] = [];
  for (const s of SURAHS) {
    const row: NormEntry[] = [];
    for (let a = 1; a <= s.numberOfAyahs; a++) {
      const text = getter(s.number, a);
      if (!text || !text.trim()) {
        // آية بلا نص تفسير في هذا المصدر: تُتخطى في البحث، ولا تُعرض.
        row.push({ origWords: [], normJoined: "" });
        continue;
      }
      const origWords: string[] = [];
      const normWords: string[] = [];
      for (const w of text.split(/\s+/)) {
        if (!w) continue;
        const nw = normalizeArabic(w, true, false, true);
        if (!nw) continue;
        origWords.push(w);
        normWords.push(nw);
      }
      row.push({ origWords, normJoined: normWords.join(" ") });
    }
    table.push(row);
  }
  normCache[source] = table;
  return table;
}

// ---- المقتطف ----
// نافذة كلمات حول أول مطابقة في النص المُطبَّع، تُعرض بالكلمات الأصلية
// مع إبراز الكلمات التي يغطيها الاستعلام. الاستعلام متعدد الكلمات يطابق
// عبارة كاملة (المسافات محفوظة في normJoined)، فيُبرز كل الكلمات التي
// تقع ضمن امتداد المطابقة. مُصدَّرة ليستطيع منسّق 1.0.122 اختبارها مباشرة.
export function buildSnippet(entry: NormEntry, query: string): SnippetSegment[] | null {
  const q = normalizeArabic(cleanSearchQuery(query.trim()), false, false, true);
  if (!q || !entry.normJoined) return null;
  const idx = entry.normJoined.indexOf(q);
  if (idx < 0) return null;
  const words: Array<{ start: number; end: number }> = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(entry.normJoined))) {
    words.push({ start: m.index, end: m.index + m[0].length });
  }
  const matchEnd = idx + q.length;
  let first = words.findIndex((w) => w.end > idx);
  let last = -1;
  for (let i = 0; i < words.length; i++) {
    if (words[i].start < matchEnd) last = i;
  }
  if (first < 0 || last < 0) return null;
  const from = Math.max(0, first - SNIPPET_BEFORE_WORDS);
  const to = Math.min(words.length - 1, last + SNIPPET_AFTER_WORDS);
  const segments: SnippetSegment[] = [];
  if (from > 0) segments.push({ text: "… ", matched: false });
  for (let i = from; i <= to; i++) {
    if (i > from) segments.push({ text: " ", matched: false });
    segments.push({ text: entry.origWords[i] ?? "", matched: i >= first && i <= last });
  }
  if (to < words.length - 1) segments.push({ text: " …", matched: false });
  return segments;
}

// ---- البحث ----
// مطابقة نصية (substring) على النص المُطبَّع، مثل بحث الأذكار في
// SearchPage — مناسبة لنثر التفسير، حيث قد تقع الكلمة المطلوبة داخل
// كلمة أخرى. يُفحص كل المصحف (المصدران معًا عند «الكل»)، ويُحسب العدد
// الكلي الحقيقي، مع تخزين أول MAX_RESULTS نتيجة فقط.
// مُصدَّرة (مع النوعين) ليستطيع منسّق 1.0.122 اختبارها مباشرة.
export function searchTafsir(query: string, filter: TafsirSourceFilter): TafsirSearchOutcome {
  const q = normalizeArabic(cleanSearchQuery(query.trim()), false, false, true);
  const empty: TafsirSearchOutcome = { hits: [], total: 0, muyassarCount: 0, jalalaynCount: 0 };
  if (!q) return empty;
  const sources: TafsirSourceId[] =
    filter === "all" ? ["muyassar", "jalalayn"] : [filter];
  const hits: TafsirHit[] = [];
  let total = 0;
  let muyassarCount = 0;
  let jalalaynCount = 0;
  for (const src of sources) {
    const getter = src === "muyassar" ? getTafsir : getTafsirJalalayn;
    const norm = getNormCache(src);
    let srcCount = 0;
    for (let s = 0; s < SURAHS.length; s++) {
      for (let a = 0; a < norm[s].length; a++) {
        const entry = norm[s][a];
        if (!entry.normJoined) continue;
        let count = 0;
        let idx = entry.normJoined.indexOf(q);
        while (idx >= 0) {
          count++;
          idx = entry.normJoined.indexOf(q, idx + q.length);
        }
        if (count === 0) continue;
        srcCount++;
        total++;
        if (hits.length >= MAX_RESULTS) continue;
        const text = getter(s + 1, a + 1);
        if (!text || !text.trim()) continue;
        hits.push({
          surahNumber: s + 1,
          ayahNumber: a + 1,
          source: src,
          text,
          occurrences: count,
          snippet: buildSnippet(entry, query),
        });
      }
    }
    if (src === "muyassar") muyassarCount = srcCount;
    else jalalaynCount = srcCount;
  }
  return { hits, total, muyassarCount, jalalaynCount };
}

const SOURCE_FILTERS: Array<{ id: TafsirSourceFilter; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "muyassar", label: "الميسر" },
  { id: "jalalayn", label: "الجلالين" },
];

function sourceEditionName(source: TafsirSourceId): string {
  return source === "muyassar" ? TAFSIR_EDITION_NAME : TAFSIR_JALALAYN_EDITION_NAME;
}

function Snippet({ segments }: { segments: SnippetSegment[] }) {
  return (
    <>
      {segments.map((seg, i) =>
        seg.matched ? (
          <mark key={i} className="bg-amber-200 dark:bg-amber-800/60 text-foreground rounded px-0.5">
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

function TafsirResultCard({ hit }: { hit: TafsirHit }) {
  const [, navigate] = useLocation();
  const surah = SURAHS[hit.surahNumber - 1];
  const ayah = getAyah(hit.surahNumber, hit.ayahNumber);

  // نفس نمط التنقل في SearchPage: فتح السورة مع تمرير إلى الآية.
  const goToAyah = useCallback(() => {
    navigate(`/surah/${hit.surahNumber}?ayah=${hit.ayahNumber}`);
  }, [navigate, hit.surahNumber, hit.ayahNumber]);

  return (
    <div
      onClick={goToAyah}
      className="bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-colors cursor-pointer"
    >
      <div className="flex items-center justify-between px-4 py-2.5 bg-muted/50 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-arabic text-sm text-primary">{surah?.name ?? ""}</span>
          <span className="text-xs text-muted-foreground">
            — الآية {toArabicNum(hit.ayahNumber)}
          </span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              hit.source === "muyassar"
                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
            }`}
          >
            {sourceEditionName(hit.source)}
          </span>
          {hit.occurrences > 1 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary hidden sm:inline">
              ذُكرت {toArabicNum(hit.occurrences)} مرات
            </span>
          )}
        </div>
        <span className="text-xs px-2.5 py-1 bg-primary/10 text-primary rounded-lg flex items-center gap-0.5 flex-shrink-0">
          <ChevronLeft className="w-3.5 h-3.5" />
          الذهاب إلى الآية
        </span>
      </div>

      <div className="p-4">
        {ayah && (
          <div className="quran-text text-xl text-right leading-loose" dir="rtl">
            {ayah.text}{" "}
            <span className="text-primary text-base">﴿{toArabicNum(hit.ayahNumber)}﴾</span>
          </div>
        )}
        <div className="text-[15px] text-right leading-loose text-foreground/90 mt-3" dir="rtl">
          {hit.snippet ? (
            <Snippet segments={hit.snippet} />
          ) : (
            // دفاعي: لا يحدث مع نتيجة مطابقة عادةً — إن لم يُبنَ مقتطف،
            // يُعرض بداية النص بدلًا من بطاقة فارغة.
            <span>{hit.text.slice(0, 220)}{hit.text.length > 220 ? " …" : ""}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TafsirSearchPage({ darkMode, toggleDarkMode }: TafsirSearchPageProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TafsirSourceFilter>("all");
  const [outcome, setOutcome] = useState<TafsirSearchOutcome | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const lastSearchRef = useRef("");

  const doSearch = useCallback((q: string, f: TafsirSourceFilter) => {
    const trimmed = q.trim();
    const key = `${f}::${trimmed}`;
    if (trimmed && key === lastSearchRef.current) return;
    lastSearchRef.current = key;
    if (!trimmed) {
      setOutcome(null);
      setSearched(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    setVisibleCount(PAGE_SIZE);
    // البحث متزامن فوق النصوص المضمّنة — بلا شبكة. التطبيع يُبنى مرة
    // واحدة عند أول بحث ثم يُعاد استعماله.
    const result = searchTafsir(trimmed, f);
    setOutcome(result);
    setLoading(false);
  }, []);

  // بحث حي أثناء الكتابة (مؤجل)، مثل SearchPage.
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setOutcome(null);
      setSearched(false);
      lastSearchRef.current = "";
      return;
    }
    const t = setTimeout(() => { doSearch(query, filter); }, 500);
    return () => clearTimeout(t);
  }, [query, filter, doSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch(query, filter);
  };

  const handleFilterChange = (f: TafsirSourceFilter) => {
    setFilter(f);
    lastSearchRef.current = "";
    if (query.trim()) doSearch(query, f);
  };

  const handleSuggestion = (word: string) => {
    setQuery(word);
    doSearch(word, filter);
  };

  const total = outcome?.total ?? 0;
  const visibleHits = useMemo(
    () => (outcome ? outcome.hits.slice(0, visibleCount) : []),
    [outcome, visibleCount]
  );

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
              <BookOpen className="w-5 h-5" /> البحث في التفسير
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        <div className="text-center mb-5">
          <div className="bismillah-text text-3xl text-primary mb-2">البحث في التفسير</div>
          <p className="text-muted-foreground text-sm">
            ابحث في {TAFSIR_EDITION_NAME} و{TAFSIR_JALALAYN_EDITION_NAME} — يعمل دون إنترنت، والبحث غير حسّاس للتشكيل
          </p>
        </div>

        {/* مصدر البحث */}
        <div className="flex gap-1 bg-muted rounded-xl p-1 mb-4" dir="rtl">
          {SOURCE_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              data-testid={`tafsir-source-${id}`}
              onClick={() => handleFilterChange(id)}
              className={`flex-1 py-2 rounded-lg text-sm font-arabic transition-all ${
                filter === id
                  ? "bg-background text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="اكتب كلمة أو عبارة للبحث في التفسير..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full bg-card border border-border rounded-xl pr-10 pl-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground font-arabic"
                dir="rtl"
              />
            </div>
            <button
              type="submit"
              disabled={!query.trim() || loading}
              className="px-5 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-colors font-arabic"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "بحث"}
            </button>
          </div>
        </form>

        {/* الحالة الفارغة: اقتراحات قبل أي بحث */}
        {!searched && !loading && (
          <div className="mb-6">
            <div className="text-xs text-muted-foreground mb-2 text-center">كلمات يبحث عنها كثيرًا — اضغط للبحث مباشرة</div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((w) => (
                <button
                  key={w}
                  onClick={() => handleSuggestion(w)}
                  className="px-3.5 py-1.5 bg-card border border-border rounded-full text-sm font-arabic text-primary hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  {w}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center mt-5 leading-relaxed">
              تُعرض لكل نتيجة الآية من المصحف، ثم مقتطف من التفسير حول الكلمة المطلوبة — اضغط أي نتيجة للانتقال إلى الآية في السورة.
            </p>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-sm">جارٍ البحث في التفسير...</span>
          </div>
        )}

        {/* عدد النتائج */}
        {searched && !loading && outcome && (
          <div className="mb-4 text-sm text-muted-foreground text-center">
            {total > 0 ? (
              <>
                وُجد {toArabicNum(total)} نتيجة لـ «{query.trim()}»
                {filter === "all" && (
                  <> — {toArabicNum(outcome.muyassarCount)} في {TAFSIR_EDITION_NAME} و{toArabicNum(outcome.jalalaynCount)} في {TAFSIR_JALALAYN_EDITION_NAME}</>
                )}
                {outcome.hits.length < total && (
                  <> — تُعرض أول {toArabicNum(outcome.hits.length)} نتيجة</>
                )}
              </>
            ) : (
              <>لم يُعثر على نتائج لـ «{query.trim()}» — جرّب كلمة أخرى أو تحقق من الإملاء</>
            )}
          </div>
        )}

        {/* النتائج */}
        {searched && !loading && outcome && total > 0 && (
          <>
            <div className="space-y-3">
              {visibleHits.map((hit) => (
                <TafsirResultCard key={`${hit.source}:${hit.surahNumber}:${hit.ayahNumber}`} hit={hit} />
              ))}
            </div>
            {visibleCount < outcome.hits.length && (
              <div className="text-center mt-5">
                <button
                  onClick={() => setVisibleCount((c) => Math.min(c + PAGE_SIZE, outcome.hits.length))}
                  className="px-5 py-2.5 bg-card border border-border rounded-xl text-sm font-arabic text-primary hover:border-primary/50 transition-colors"
                >
                  عرض المزيد ({toArabicNum(outcome.hits.length - visibleCount)} نتيجة متبقية)
                </button>
              </div>
            )}
          </>
        )}

        <div className="text-center text-xs text-muted-foreground mt-6">
          جميع النصوص مضمّنة في التطبيق (رواية قالون عن نافع) — تعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
