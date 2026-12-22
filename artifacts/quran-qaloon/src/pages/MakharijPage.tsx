// مخارج الحروف — دليل تفاعلي للمخارج الخمسة العامة والسبعة عشر مخرجًا.
// الأمثلة تُستخرج وقت التشغيل من المصحف المضمّن (رواية قالون عن نافع
// فقط) — لا أمثلة مكتوبة يدويًا ولا شبكة ولا ذكاء اصطناعي.
// التقدّم محفوظ محليًا في localStorage بمفتاح quran_makharij_learned.
import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight, Moon, Sun, BookOpen, Check, CheckCircle2,
  ChevronDown, Mic,
} from "lucide-react";
import { getAyah, displayAyahText } from "@/data/quran-text";
import { SURAHS } from "@/data/surahs";

const STORAGE_KEY = "quran_makharij_learned";
const TOTAL = 17;

interface Makhraj {
  id: string;
  outlet: string;
  name: string;
  letters: string;
  find: string;
  note: string;
}

// المخارج الخمسة العامة مقسّمة إلى المخارج السبعة عشر.
const MAKHARIJ: Makhraj[] = [
  { id: "jawf", outlet: "الجوف", name: "الجوف", letters: "ا و ي", find: "ا", note: "مخرج حروف المد الثلاثة من جوف الفم والحلق." },
  { id: "halq-aqsa", outlet: "الحلق", name: "أقصى الحلق", letters: "ء هـ", find: "ء", note: "أبعد الحلق عن الفم، مخرج الهمزة والهاء." },
  { id: "halq-wasat", outlet: "الحلق", name: "وسط الحلق", letters: "ع ح", find: "ع", note: "وسط الحلق، مخرج العين والحاء." },
  { id: "halq-adna", outlet: "الحلق", name: "أدنى الحلق", letters: "غ خ", find: "غ", note: "أقرب الحلق إلى الفم، مخرج الغين والخاء." },
  { id: "lisan-qaf", outlet: "اللسان", name: "أقصى اللسان", letters: "ق", find: "ق", note: "أقصى اللسان مع ما يحاذيه من الحنك الأعلى." },
  { id: "lisan-kaf", outlet: "اللسان", name: "أقصى اللسان أسفله", letters: "ك", find: "ك", note: "أسفل من مخرج القاف قليلًا، مخرج الكاف." },
  { id: "lisan-wasat", outlet: "اللسان", name: "وسط اللسان", letters: "ج ش ي", find: "ج", note: "وسط اللسان مع ما يحاذيه من الحنك الأعلى." },
  { id: "lisan-dad", outlet: "اللسان", name: "حافة اللسان", letters: "ض", find: "ض", note: "إحدى حافتي اللسان مع ما يحاذيها من الأضراس." },
  { id: "lisan-lam", outlet: "اللسان", name: "حافة اللسان (أدنى)", letters: "ل", find: "ل", note: "أدنى حافة اللسان إلى منتهاها مع ما يحاذيها من اللثة." },
  { id: "lisan-nun", outlet: "اللسان", name: "طرف اللسان", letters: "ن", find: "ن", note: "طرف اللسان مع ما يحاذيه من لثة الثنايا العليا." },
  { id: "lisan-ra", outlet: "اللسان", name: "طرف اللسان (الراء)", letters: "ر", find: "ر", note: "طرف اللسان مع ظهره، أدخل قليلًا من مخرج النون." },
  { id: "lisan-tdt", outlet: "اللسان", name: "طرف اللسان وأصول الثنايا", letters: "ط د ت", find: "ط", note: "طرف اللسان مع أصول الثنايا العليا." },
  { id: "lisan-ssz", outlet: "اللسان", name: "طرف اللسان وبين الثنايا", letters: "ص س ز", find: "ص", note: "طرف اللسان مع ما بين الثنايا العليا والسفلى." },
  { id: "lisan-thth", outlet: "اللسان", name: "طرف اللسان وأطراف الثنايا", letters: "ظ ذ ث", find: "ظ", note: "طرف اللسان مع أطراف الثنايا العليا." },
  { id: "shafatan-fa", outlet: "الشفتان", name: "بطن الشفة السفلى", letters: "ف", find: "ف", note: "بطن الشفة السفلى مع أطراف الثنايا العليا." },
  { id: "shafatan-bmw", outlet: "الشفتان", name: "الشفتان", letters: "ب م و", find: "ب", note: "بانطباق الشفتين للباء والميم، وانفتاحهما للواو." },
  { id: "khayshum", outlet: "الخيشوم", name: "الخيشوم (الغنة)", letters: "نْ مْ", find: "نّ", note: "الغنة صوت يخرج من الخيشوم، يلازم النون والميم." },
];

const OUTLETS = ["الجوف", "الحلق", "اللسان", "الشفتان", "الخيشوم"];

interface Example {
  surah: number;
  ayah: number;
  text: string;
  word: string;
}

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function loadLearned(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr.filter((id) => MAKHARIJ.some((m) => m.id === id)) : []);
  } catch {
    return new Set();
  }
}

function saveLearned(s: Set<string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...s]));
  } catch {
    // storage unavailable
  }
}

export default function MakharijPage({
  darkMode,
  toggleDarkMode,
}: {
  darkMode: boolean;
  toggleDarkMode: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [learned, setLearned] = useState<Set<string>>(() => loadLearned());

  // أول آيتين من المصحف المضمّن فيهما كلمة تحوي الحرف المطلوب.
  const examplesById = useMemo(() => {
    const out: Record<string, Example[]> = {};
    for (const m of MAKHARIJ) {
      const list: Example[] = [];
      for (const s of SURAHS) {
        if (list.length >= 2) break;
        for (let a = 1; a <= s.numberOfAyahs && list.length < 2; a++) {
          const ayah = getAyah(s.number, a);
          if (!ayah) continue;
          const text = displayAyahText(s.number, a, ayah.text);
          const word = text.split(/\s+/).find((w) => w.includes(m.find));
          if (word) list.push({ surah: s.number, ayah: a, text, word });
        }
      }
      out[m.id] = list;
    }
    return out;
  }, []);

  const doneCount = learned.size;
  const pct = Math.round((doneCount / TOTAL) * 100);

  const toggleLearned = (id: string) => {
    setLearned((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveLearned(next);
      return next;
    });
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
              <Mic className="w-5 h-5" /> مخارج الحروف
            </div>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        <div className="bg-card border border-border rounded-3xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-arabic text-base font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              تقدّمك في المخارج
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">
              <bdi dir="ltr" className="tabular-nums">{doneCount} / {TOTAL}</bdi> مخرجًا
            </span>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            اضغط على أي مخرج لتقرأ شرحه وأمثلته من المصحف، ثم اضغط «أتقنت هذا المخرج».
          </div>
        </div>

        {OUTLETS.map((outlet) => (
          <div key={outlet} className="mb-5">
            <div className="font-arabic text-lg font-bold text-primary mb-2 px-1">{outlet}</div>
            <div className="space-y-3">
              {MAKHARIJ.filter((m) => m.outlet === outlet).map((m, idx) => {
                const isOpen = openId === m.id;
                const isDone = learned.has(m.id);
                const examples = examplesById[m.id] ?? [];
                return (
                  <div
                    key={m.id}
                    data-testid={`makhraj-${m.id}`}
                    className={`bg-card border rounded-3xl overflow-hidden transition-all ${
                      isDone ? "border-emerald-300 dark:border-emerald-700" : "border-border"
                    }`}
                  >
                    <button onClick={() => setOpenId(isOpen ? null : m.id)} className="w-full flex items-center gap-3 p-4 text-right">
                      <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${isDone ? "bg-emerald-500 text-white" : "bg-primary/10 text-primary"}`}>
                        {isDone ? <Check className="w-5 h-5" /> : toArabicNum(idx + 1)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-arabic text-base font-bold truncate">{m.name}</span>
                        <span className="block font-arabic text-lg text-primary mt-0.5">{m.letters}</span>
                      </span>
                      <ChevronDown className={`w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4">
                        <p className="text-[15px] leading-relaxed text-foreground mb-4">{m.note}</p>
                        {examples.length > 0 && (
                          <div className="space-y-3 mb-4">
                            <div className="text-sm font-arabic font-bold text-muted-foreground">أمثلة من المصحف:</div>
                            {examples.map((ex) => {
                              const surahName = SURAHS[ex.surah - 1]?.name ?? "";
                              const parts = ex.text.split(ex.word);
                              return (
                                <div key={`${ex.surah}:${ex.ayah}`} className="rounded-2xl border border-border bg-background p-3">
                                  <div className="quran-text text-right leading-loose" dir="rtl" style={{ fontSize: "20px" }}>
                                    {parts[0]}
                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{ex.word}</span>
                                    {parts.slice(1).join(ex.word)}
                                  </div>
                                  <div className="text-xs text-muted-foreground mt-2 text-right">
                                    سورة {surahName} — آية {toArabicNum(ex.ayah)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <button
                          data-testid={`makhraj-done-${m.id}`}
                          onClick={() => toggleLearned(m.id)}
                          className={`w-full py-3 rounded-2xl font-arabic text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                            isDone ? "bg-muted text-muted-foreground" : "bg-emerald-600 text-white hover:opacity-90"
                          }`}
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          {isDone ? "مخرج مُتقَن — اضغط للتراجع" : "أتقنت هذا المخرج"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="text-center text-xs text-muted-foreground mt-4">
          جميع الأمثلة من المصحف المضمّن في التطبيق (رواية قالون عن نافع) — تعمل دون إنترنت
        </div>
        <div className="h-8" />
      </div>
    </div>
  );
}
