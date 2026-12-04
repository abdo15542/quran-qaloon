// فضائل السور (1.0.121): السور التي ثبت لها فضل خاص بأحاديث صحيحة
// أو حسنة، مع تسمية مصدر كل حديث — لا حديث مخترع ولا فضل ضعيف.
// القاعدة: إن لم نكن واثقين من لفظ الحديث أو مصدره، حُذفت السورة
// كلها. أسماء السور وأرقامها وعدد آياتها من بيانات التطبيق (SURAHS)،
// ولم تُكتب أي سورة يدويًا. كل شيء دون إنترنت وبدون ذكاء اصطناعي.
//
// السور المدرجة (9 مداخل تغطي 10 سور):
// الفاتحة (البخاري)، البقرة (مسلم؛ البخاري ومسلم)، الزهراوان البقرة
// وآل عمران (مسلم)، آية الكرسي (مسلم؛ البخاري)، الكهف (مسلم؛ الحاكم)،
// السجدة (الترمذي)، الملك (الترمذي)، الإخلاص (البخاري)، المعوذتان
// الفلق والناس (مسلم).
//
// السور المحذوفة عمدًا: يس (حديث «قلب القرآن» ضعيف لا يثبت)، الواقعة
// (حديث «لم تصبه فاقة» ضعيف)، الرحمن (حديث «عروس القرآن» ضعيف)،
// الدخان والحشر (ما يُروى في فضلهما الخاص ضعيف)، الكافرون والزلزلة
// (أحاديث «تعدل ربع/نصف القرآن» مختلف في صحتها فحُذفت احتياطًا).
// الصفحة تقول ذلك صراحة في الملاحظة أسفل القائمة.
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, BookOpen, ChevronDown, Moon, Sparkles, Sun } from "lucide-react";
import { SURAHS } from "@/data/surahs";

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

interface FadaelHadith {
  label: string;
  text: string;
  source: string;
}

interface FadaelEntry {
  surahs: number[];
  title: string;
  summary: string;
  ayahRef?: string;
  hadiths: FadaelHadith[];
}

const FADAEL: FadaelEntry[] = [
  {
    surahs: [1],
    title: "أعظم سورة في القرآن",
    summary: "أخبر النبي ﷺ أنها أعظم سورة في القرآن، وأنها السبع المثاني والقرآن العظيم.",
    hadiths: [
      {
        label: "أعظم سورة",
        text: "«الحمد لله رب العالمين هي السبع المثاني والقرآن العظيم الذي أوتيته»",
        source: "صحيح البخاري",
      },
      {
        label: "رقية",
        text: "«وما يدريك أنها رقية»",
        source: "صحيح البخاري",
      },
    ],
  },
  {
    surahs: [2],
    title: "الشيطان ينفر من البيت الذي تُقرأ فيه",
    summary: "من قرأها في بيته نفر منه الشيطان، وآخر آيتين منها تكفيان قارئهما في ليلته.",
    hadiths: [
      {
        label: "نفور الشيطان",
        text: "«لا تجعلوا بيوتكم مقابر، إن الشيطان ينفر من البيت الذي تُقرأ فيه سورة البقرة»",
        source: "صحيح مسلم",
      },
      {
        label: "آخر آيتين",
        text: "«من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه»",
        source: "صحيح البخاري وصحيح مسلم",
      },
    ],
  },
  {
    surahs: [2, 3],
    title: "الزهراوان تشفعان لأصحابهما يوم القيامة",
    summary: "البقرة وآل عمران تأتيان يوم القيامة تحاجّان عن أصحابهما.",
    hadiths: [
      {
        label: "الزهراوان",
        text: "«اقرؤوا الزهراوين: البقرة وسورة آل عمران، فإنهما تأتيان يوم القيامة كأنهما غمامتان، أو كأنهما غيايتان، أو كأنهما فرقان من طير صواف، تحاجان عن أصحابهما»",
        source: "صحيح مسلم",
      },
    ],
  },
  {
    surahs: [2],
    ayahRef: "الآية ٢٥٥",
    title: "آية الكرسي: أعظم آية في كتاب الله",
    summary: "أعظم آية في القرآن، ومن قرأها إذا أوى إلى فراشه لم يزل عليه من الله حافظ، ولا يقربه شيطان حتى يصبح.",
    hadiths: [
      {
        label: "أعظم آية",
        text: "سأل النبي ﷺ أُبيّ بن كعب: «أي آية في كتاب الله معك أعظم؟» فقال: «الله لا إله إلا هو الحي القيوم»، فقال ﷺ: «ليهنك العلم أبا المنذر»",
        source: "صحيح مسلم",
      },
      {
        label: "حافظ من الشيطان",
        text: "«إذا أويت إلى فراشك فاقرأ آية الكرسي... فإنك لن يزال عليك من الله حافظ، ولا يقربك شيطان حتى تصبح»",
        source: "صحيح البخاري",
      },
    ],
  },
  {
    surahs: [18],
    title: "حفظ عشر آيات من أولها عصمة من الدجال",
    summary: "من حفظ عشر آيات من أول سورة الكهف عُصم من فتنة الدجال، وقراءتها يوم الجمعة نور بين الجمعتين.",
    hadiths: [
      {
        label: "عصمة من الدجال",
        text: "«من حفظ عشر آيات من أول سورة الكهف عُصم من الدجال»",
        source: "صحيح مسلم",
      },
      {
        label: "نور بين الجمعتين",
        text: "«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»",
        source: "المستدرك للحاكم — صححه الألباني",
      },
    ],
  },
  {
    surahs: [32],
    title: "كان النبي ﷺ لا ينام حتى يقرأها",
    summary: "كان ﷺ لا ينام حتى يقرأ سورة السجدة وسورة الملك.",
    hadiths: [
      {
        label: "قبل النوم",
        text: "«كان رسول الله ﷺ لا ينام حتى يقرأ الم تنزيل السجدة وتبارك الذي بيده الملك»",
        source: "سنن الترمذي — قال الترمذي: حديث حسن صحيح",
      },
    ],
  },
  {
    surahs: [67],
    title: "ثلاثون آية شفعت لرجل حتى غُفر له",
    summary: "سورة الملك شفعت لرجل حتى غُفر له.",
    hadiths: [
      {
        label: "شفاعة ومغفرة",
        text: "«سورة من القرآن ثلاثون آية شفعت لرجل حتى غُفر له، وهي سورة: تبارك الذي بيده الملك»",
        source: "سنن الترمذي — قال الترمذي: حديث حسن",
      },
    ],
  },
  {
    surahs: [112],
    title: "تعدل ثلث القرآن",
    summary: "سورة الإخلاص تعدل ثلث القرآن.",
    hadiths: [
      {
        label: "ثلث القرآن",
        text: "«والذي نفسي بيده إنها لتعدل ثلث القرآن»",
        source: "صحيح البخاري",
      },
    ],
  },
  {
    surahs: [113, 114],
    title: "المعوذتان: لم يُرَ مثلهن قط",
    summary: "الفلق والناس: آيات لم يُرَ مثلهن قط، وكان النبي ﷺ يتعوذ بهما.",
    hadiths: [
      {
        label: "لم يُرَ مثلهن",
        text: "«ألم تر آيات أُنزلت الليلة لم يُرَ مثلهن قط: قل أعوذ برب الفلق، وقل أعوذ برب الناس»",
        source: "صحيح مسلم",
      },
    ],
  },
];

function toArabicNum(n: number): string {
  return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[parseInt(d)]);
}

function surahName(n: number): string {
  return SURAHS.find((s) => s.number === n)?.name ?? `سورة ${n}`;
}

function surahAyahs(n: number): number {
  return SURAHS.find((s) => s.number === n)?.numberOfAyahs ?? 0;
}

export default function FadaelPage({ darkMode, toggleDarkMode }: Props) {
  const [, navigate] = useLocation();
  const [expanded, setExpanded] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-background" data-testid="fadael-page">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link href="/">
              <button className="p-2 rounded-full hover:bg-muted transition-colors" aria-label="رجوع">
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-arabic text-lg text-primary">فضائل السور</span>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          فضل السور الثابت عن النبي ﷺ بأحاديث صحيحة أو حسنة، مع تسمية مصدر كل حديث. اضغط أي سورة لعرض حديثها ومصدره.
        </p>

        <div className="space-y-3">
          {FADAEL.map((entry, i) => {
            const open = expanded === i;
            return (
              <div key={entry.surahs.join("-") + entry.title} className="card-modern overflow-hidden" data-testid="fadael-row">
                <button
                  onClick={() => setExpanded(open ? null : i)}
                  className="w-full p-4 text-right flex items-start gap-3 hover:bg-muted/50 transition-colors"
                  aria-expanded={open}
                >
                  <span className="shrink-0 w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-arabic text-lg">
                    {toArabicNum(entry.surahs[0])}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-arabic text-lg text-foreground">
                      سورة {entry.surahs.map(surahName).join(" وسورة ")}
                      {entry.ayahRef ? ` — ${entry.ayahRef}` : ""}
                    </span>
                    <span className="block text-sm text-primary mt-0.5">{entry.title}</span>
                    <span className="block text-xs text-muted-foreground mt-1">
                      {toArabicNum(surahAyahs(entry.surahs[0]))} آية
                      {entry.surahs.length > 1 ? ` • سورتان` : ""}
                      {" • "}
                      {toArabicNum(entry.hadiths.length)} {entry.hadiths.length === 1 ? "حديث" : "أحاديث"}
                    </span>
                  </span>
                  <ChevronDown className={`w-5 h-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                  <div className="px-4 pb-4 pt-1 border-t border-border">
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">{entry.summary}</p>
                    <div className="space-y-3">
                      {entry.hadiths.map((h) => (
                        <div key={h.label} className="rounded-lg bg-muted/60 p-3">
                          <div className="text-xs font-arabic text-primary mb-1">{h.label}</div>
                          <div className="font-arabic text-base leading-loose text-foreground" dir="rtl">
                            {h.text}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">المصدر: {h.source}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {entry.surahs.map((n) => (
                        <button
                          key={n}
                          onClick={() => navigate(`/surah/${n}`)}
                          className="flex items-center gap-1 text-sm text-primary border border-border rounded-full px-3 py-1.5 hover:bg-muted transition-colors"
                        >
                          <BookOpen className="w-4 h-4" />
                          افتح سورة {surahName(n)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            هذه الصفحة تذكر فقط السور التي ثبت لها فضل خاص بأحاديث صحيحة أو حسنة. بقية السور لم يُثبت لها فضل خاص،
            وفضلها داخل في فضل القرآن كله.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">
            مثال: سورة يس — حديث «يس قلب القرآن» الوارد في فضلها ضعيف لا يثبت، فلم ندرج لها فضلًا خاصًا. وكذلك
            الواقعة والرحمن والدخان والحشر: ما يُروى في فضلها الخاص لا يثبت، فلم ندرجها.
          </p>
        </div>
      </div>
    </div>
  );
}
