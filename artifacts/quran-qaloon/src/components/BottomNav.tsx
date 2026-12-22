import { Link, useLocation } from "wouter";
import { BookOpen, ScrollText, Hash, Search, Download } from "lucide-react";

/* شريط سفلي ملوّن (1.0.124): لكل قسم لونه الزاهي كما في بلاطات الرئيسية. */
const NAV_ITEMS = [
  { path: "/", label: "القرآن", icon: BookOpen, exact: true, color: "#047857", darkColor: "#6ee7b7", gradient: "linear-gradient(140deg,#10b981,#047857)" },
  { path: "/athkar", label: "الأذكار", icon: ScrollText, color: "#7c3aed", darkColor: "#c4b5fd", gradient: "linear-gradient(140deg,#8b5cf6,#6d28d9)" },
  { path: "/downloads", label: "التحميلات", icon: Download, color: "#0284c7", darkColor: "#7dd3fc", gradient: "linear-gradient(140deg,#0ea5e9,#1d4ed8)" },
  { path: "/tasbeeh", label: "التسبيح", icon: Hash, color: "#d97706", darkColor: "#fcd34d", gradient: "linear-gradient(140deg,#fbbf24,#d97706)" },
  { path: "/search", label: "البحث", icon: Search, color: "#e11d48", darkColor: "#fda4af", gradient: "linear-gradient(140deg,#fb7185,#e11d48)" },
];

export default function BottomNav() {
  const [location] = useLocation();

  // الرئيسية (1.0.125) بلا شريط سفلي كما في الواجهة المرجعية —
  // كل وجهاته موجودة في بلاطات الرئيسية وقائمة الثلاث شرطات.
  // الشريط باقٍ في بقية الصفحات.
  if (location === "/" || location === "") return null;

  const isActive = (path: string, exact?: boolean) => {
    if (exact) return location === path || location === path + "/";
    return location.startsWith(path);
  };

  return (
    <nav className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-4 right-4 z-50">
      <div className="max-w-md mx-auto flex bg-card/95 backdrop-blur border border-border rounded-[2rem] shadow-[0_16px_44px_-10px_rgb(1_73_62/0.45)] p-1.5">
        {NAV_ITEMS.map(({ path, label, icon: Icon, exact, color, darkColor, gradient }) => {
          const active = isActive(path, exact);
          return (
            <Link key={path} href={path} className="flex-1">
              <button
                className={`w-full flex flex-col items-center gap-0.5 py-2 px-1 rounded-[1.6rem] transition-all duration-200 active:scale-95 ${
                  active ? "text-white shadow-md" : "hover:bg-muted nav-inactive"
                }`}
                // (1.0.134) Dark mode: light tints of the same hues —
                // the saturated light-mode colours measured 3.2–4.5:1
                // on the dark bar; these are all >7:1.
                style={active ? { background: gradient } : ({ color, ["--nav-dark" as string]: darkColor } as React.CSSProperties)}
                data-nav-color={darkColor}
              >
                <Icon className={`w-5 h-5 ${active ? "scale-105" : ""}`} />
                <span className="text-[11px] font-bold leading-none">{label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
