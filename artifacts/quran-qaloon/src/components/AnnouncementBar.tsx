import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation } from "wouter";
import { Bell, ChevronLeft, Download, Lightbulb, Megaphone, RefreshCw, X } from "lucide-react";
import { getActiveAnnouncements, type Announcement, type AnnouncementKind } from "@/data/announcements";
import AnnouncementDetailSheet from "@/components/AnnouncementDetailSheet";
import {
  getCurrentUpdate, subscribeUpdate, downloadAndInstallUpdate,
  installDownloadedUpdate, openInstallPermissionSettings,
  type UpdateInfo, type DownloadState,
} from "@/lib/appUpdate";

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

/**
 * ورقة التحديث (1.0.131): ضغطة واحدة تحمّل الإصدار الجديد وتثبّته
 * فوق الحالي. أول مرة قد يطلب أندرويد «السماح من هذا المصدر» —
 * نشرحها بالعربية ونفتح شاشتها، ثم يُثبَّت المحمَّل دون إعادة تحميل.
 */
export function UpdateSheet({ update, onClose }: { update: UpdateInfo; onClose: () => void }) {
  const [state, setState] = useState<DownloadState | null>(null);
  const busy = state?.phase === "downloading";
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-label="تحديث جديد">
      <div className="absolute inset-0 bg-black/45" onClick={busy ? undefined : onClose} />
      <div className="sheet-up relative w-full max-w-md bg-background rounded-t-[1.8rem] px-5 pt-4 shadow-2xl"
        style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom, 0px))" }}>
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-white"
            style={{ background: "linear-gradient(135deg,#0A7D5C,#01493E)" }}>
            <Download className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-extrabold text-[16px] text-foreground">
              تحديث جديد {update.versionName} متاح
            </div>
            <div className="text-[13px] text-muted-foreground leading-relaxed mt-0.5">
              اضغط الزر فيُحمَّل التحديث ويُثبَّت فوق نسختك الحالية مباشرة —
              دون حذف التطبيق ودون فقدان أي شيء.
            </div>
          </div>
          <button onClick={onClose} disabled={busy} aria-label="إغلاق"
            className="p-2 rounded-full hover:bg-muted transition-colors disabled:opacity-40">
            <X className="w-5 h-5" />
          </button>
        </div>

        {state?.phase === "downloading" && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-[12.5px] font-bold text-foreground mb-1.5">
              <span>جارٍ تحميل التحديث…</span>
              <span className="tabular-nums">{state.percent}٪</span>
            </div>
            <div className="h-2.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full transition-[width] duration-300"
                style={{ width: `${state.percent}%`, background: "linear-gradient(90deg,#0A7D5C,#01493E)" }} />
            </div>
          </div>
        )}

        {state?.phase === "needs-permission" && (
          <div className="mt-4 rounded-2xl border border-amber-500/50 bg-amber-400/15 px-4 py-3 text-[13px] leading-relaxed text-foreground">
            تم تحميل التحديث. أول مرة فقط: فعّل «السماح من هذا المصدر» لترتيل ليبيا
            في الشاشة التي فُتحت لك، ثم ارجع واضغط «ثبّت الآن».
          </div>
        )}
        {state?.phase === "installing" && (
          <div className="mt-4 rounded-2xl border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-[13px] leading-relaxed text-foreground">
            بدأ التثبيت — أكمل من شاشة أندرويد التي ظهرت لك.
          </div>
        )}
        {state?.phase === "not-ready" && (
          <div className="mt-4 rounded-2xl border border-amber-500/50 bg-amber-400/15 px-4 py-3 text-[13px] leading-relaxed text-foreground">
            التحديث الجديد يُجهَّز الآن على الخادم ولم يكتمل ملفه بعد —
            انتظر بضع دقائق ثم اضغط «حمّل وثبّت الآن» مجددًا.
          </div>
        )}
        {state?.phase === "error" && (
          <div className="mt-4 rounded-2xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-[13px] leading-relaxed text-foreground">
            {state.message}
          </div>
        )}

        <div className="mt-4 flex gap-2.5">
          {state?.phase === "needs-permission" ? (
            <>
              <button onClick={() => void installDownloadedUpdate(setState)}
                className="flex-1 py-3 rounded-2xl font-extrabold text-white text-[15px] active:scale-[0.98] transition-transform"
                style={{ background: "linear-gradient(135deg,#0A7D5C,#01493E)" }}>
                ثبّت الآن
              </button>
              <button onClick={() => void openInstallPermissionSettings()}
                className="px-4 py-3 rounded-2xl font-bold border border-border bg-card text-foreground text-[14px] active:scale-[0.98] transition-transform">
                فتح الإعدادات
              </button>
            </>
          ) : (
            <button
              disabled={busy || state?.phase === "installing"}
              onClick={() => void downloadAndInstallUpdate(update, setState)}
              className="flex-1 py-3 rounded-2xl font-extrabold text-white text-[15px] active:scale-[0.98] transition-transform disabled:opacity-60 flex items-center justify-center gap-2"
              style={{ background: "linear-gradient(135deg,#0A7D5C,#01493E)" }}>
              {state?.phase === "error" || state?.phase === "not-ready" ? <><RefreshCw className="w-4 h-4" /> إعادة المحاولة</>
                : busy ? "جارٍ التحميل…"
                : <><Download className="w-4 h-4" /> حمّل وثبّت الآن</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AnnouncementBar({ slim = false }: { slim?: boolean }) {
  const [, navigate] = useLocation();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Announcement | null>(null);
  const [updateOpen, setUpdateOpen] = useState(false);
  // إشعار التحديث (1.0.131) يتصدر الشريط دائمًا عند توفر إصدار أحدث.
  const update = useSyncExternalStore(subscribeUpdate, getCurrentUpdate, getCurrentUpdate);
  // عند وصول تحديث أثناء الاستخدام يتصدر الشريط فورًا (1.0.133).
  useEffect(() => {
    if (update) setIndex(0);
  }, [update]);

  const visible = useMemo<Announcement[]>(() => {
    const items = getActiveAnnouncements();
    if (!update) return items;
    return [
      {
        id: "app-update",
        kind: "news" as const,
        title: `🔔 تحديث جديد ${update.versionName} متاح`,
        body: "اضغط هنا ليُحمَّل ويُثبَّت فوق نسختك الحالية فورًا.",
      },
      ...items,
    ];
  }, [update]);
  if (visible.length === 0) return null;
  const current = visible[index % visible.length];

  const open = () => {
    if (current.id === "app-update") setUpdateOpen(true);
    else if (current.link) navigate(current.link);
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
            {/* (1.0.134) 3 lines + foreground/75: body was cut mid-phrase
                at 2 lines and muted-on-amber was low contrast in dark. */}
            <div className="text-[11.5px] text-foreground/75 dark:text-foreground/85 leading-snug line-clamp-3">{current.body}</div>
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
        {updateOpen && update && (
          <UpdateSheet update={update} onClose={() => setUpdateOpen(false)} />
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
          <div className="text-[13px] text-foreground/75 dark:text-foreground/85 leading-relaxed mt-0.5">{current.body}</div>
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
      {updateOpen && update && (
        <UpdateSheet update={update} onClose={() => setUpdateOpen(false)} />
      )}
    </>
  );
}
