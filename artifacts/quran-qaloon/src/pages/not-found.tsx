import { Link } from "wouter";
import { Compass } from "lucide-react";

/** صفحة غير موجودة — بالعربية وبألوان التطبيق (1.0.127). */
export default function NotFound() {
  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm bg-card border border-border rounded-[2rem] shadow-[0_10px_28px_-16px_rgb(1_73_62/0.45)] p-8 text-center">
        <span className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <Compass className="w-8 h-8" />
        </span>
        <h1 className="text-2xl font-extrabold text-foreground">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          يبدو أن الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت.
        </p>
        <Link href="/">
          <button className="mt-5 w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-[15px] active:scale-[0.98] transition-transform">
            العودة إلى الرئيسية
          </button>
        </Link>
      </div>
    </div>
  );
}
