import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Bell, ChevronLeft, Lightbulb, Megaphone } from "lucide-react";
import { getActiveAnnouncements, type Announcement, type AnnouncementKind } from "@/data/announcements";
import AnnouncementDetailSheet from "@/components/AnnouncementDetailSheet";

function kindIcon(kind: AnnouncementKind) {
  if (kind === "news") return <Megaphone className="w-5 h-5 text-white" />;
  if (kind === "tip") return <Lightbulb className="w-5 h-5 text-white" />;
  return <Bell className="w-5 h-5 text-white" />;
}

function kindChip(kind: AnnouncementKind) {
  if (kind === "news") return "tile tile-amber";
  if (kind === "tip") return "tile tile-sky";
  return "tile tile-emerald";
}

function kindTint(kind: AnnouncementKind) {
  if (kind === "news") return "from-amber-400/35 via-amber-400/15 to-card border-amber-500/50";
  if (kind === "tip") return "from-sky-500/25 via-sky-500/10 to-card border-sky-500/40";
  return "from-emerald-500/25 via-emerald-500/10 to-card border-emerald-500/40";
}

/**
 * لوحة تنبيهات وأخبار أعلى الرئيسية (1.0.70):
 * - لا تُخفى أبدًا: لا زر إغلاق ولا حفظ إغلاق — تبقى ظاهرة دائمًا.
 * - الضغط على الخبر يفتحه مباشرة: إن كان له رابط ينتقل إليه فورًا،
 *   وإن لم يكن يفتح ورقة تفاصيل الخبر نفسه.
 * - زر السهم يتنقّل بين الأخبار، والنقاط توضح موضعك، مع حركة ناعمة عند التبديل.
 * تختفي اللوحة كليًا فقط عند عدم وجود أخبار نشطة.
 */
export default function AnnouncementBar({ slim = false }: { slim?: boolean }) {
  const [, navigate] = useLocation();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Announcement | null>(null);

  const visible = useMemo(() => getActiveAnnouncements(), []);
  if (visible.length === 0) return null;
  const current = visible[index % visible.length];

  const open = () => {
    if (current.link) navigate(current.link);
    else setSelected(current);
  };

  // نسخة نحيفة لرئيسية 1.0.125: سطر واحد تحت الشريط العلوي،
  // لكنها ظاهرة دائمًا ولا تُخفى — الضغط يفتح الخبر نفسه.
  if (slim) {
    return (
      <>
        <div
          role="button"
          tabIndex={0}
          onClick={open}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") open();
          }}
          className={`w-full rounded-2xl border bg-gradient-to-l px-3 py-2 mb-3 flex items-center gap-2.5 shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.99] cursor-pointer ${kindTint(current.kind)}`}
        >
          <span className={`w-8 h-8 rounded-xl shadow-sm flex items-center justify-center shrink-0 ${kindChip(current.kind)}`}>
            {kindIcon(current.kind)}
          </span>
          <div key={current.id} className="flex-1 min-w-0 animate-fade-up">
            <div className="font-bold text-[13px] text-foreground leading-snug truncate">{current.title}</div>
            <div className="text-[11.5px] text-muted-foreground leading-snug line-clamp-2">{current.body}</div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {visible.map((a, i) => (
              <span
                key={a.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index % visible.length ? "w-3.5 bg-primary" : "w-1.5 bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
          {visible.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIndex((i) => (i + 1) % visible.length);
              }}
              className="p-1.5 rounded-full bg-card/90 shadow-sm hover:bg-card transition-colors text-muted-foreground shrink-0"
              title="الخبر التالي"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
        {selected && (
          <AnnouncementDetailSheet announcement={selected} onClose={() => setSelected(null)} />
        )}
      </>
    );
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") open();
        }}
        className={`w-full rounded-3xl border bg-gradient-to-l p-4 mb-6 flex items-start gap-3 shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.99] cursor-pointer ${kindTint(current.kind)}`}
      >
        <span className={`w-11 h-11 rounded-2xl shadow-sm flex items-center justify-center shrink-0 ${kindChip(current.kind)}`}>
          {kindIcon(current.kind)}
        </span>
        <div key={current.id} className="flex-1 min-w-0 animate-fade-up">
          <div className="font-bold text-[15px] text-foreground leading-snug">{current.title}</div>
          <div className="text-[13px] text-muted-foreground leading-relaxed mt-0.5">{current.body}</div>
          <div className="flex items-center gap-1.5 mt-2.5">
            {visible.map((a, i) => (
              <span
                key={a.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index % visible.length ? "w-4 bg-primary" : "w-1.5 bg-muted-foreground/30"
                }`}
              />
            ))}
            <span className="text-[11px] text-muted-foreground mr-1.5">اضغط لعرض الخبر</span>
          </div>
        </div>
        {visible.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIndex((i) => (i + 1) % visible.length);
            }}
            className="p-2 rounded-full bg-card/90 shadow-sm hover:bg-card transition-colors text-muted-foreground shrink-0"
            title="الخبر التالي"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>
      {selected && (
        <AnnouncementDetailSheet announcement={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}
