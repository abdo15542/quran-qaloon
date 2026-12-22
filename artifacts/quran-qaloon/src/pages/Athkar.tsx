import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Moon, Sun, ChevronLeft, Bell, BellOff } from "lucide-react";
import { ATHKAR_CATEGORIES } from "@/data/athkar";
import { useAthkarReminders } from "@/hooks/useAthkarReminders";

interface AthkarProps {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

const colorMap: Record<string, string> = {
  amber: "tile tile-amber",
  indigo: "tile tile-indigo",
  emerald: "tile tile-emerald",
  teal: "tile tile-teal",
  violet: "tile tile-violet",
  orange: "tile tile-orange",
  rose: "tile tile-rose",
  sky: "tile tile-sky",
};

const textColorMap: Record<string, string> = {
  amber: "text-white",
  indigo: "text-white",
  emerald: "text-white",
  teal: "text-white",
  violet: "text-white",
  orange: "text-white",
  rose: "text-white",
  sky: "text-white",
};

const badgeColorMap: Record<string, string> = {
  amber: "bg-white/25 text-white",
  indigo: "bg-white/25 text-white",
  emerald: "bg-white/25 text-white",
  teal: "bg-white/25 text-white",
  violet: "bg-white/25 text-white",
  orange: "bg-white/25 text-white",
  rose: "bg-white/25 text-white",
  sky: "bg-white/25 text-white",
};

export default function Athkar({ darkMode, toggleDarkMode }: AthkarProps) {
  const {
    morningEnabled,
    morningTime,
    eveningEnabled,
    eveningTime,
    bedtimeEnabled,
    bedtimeTime,
    afterPrayerEnabled,
    status,
    setMorning,
    setEvening,
    setBedtime,
    setAfterPrayer,
  } = useAthkarReminders();
  const [reminderBusy, setReminderBusy] = useState(false);

  const handleMorningToggle = async () => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setMorning(!morningEnabled, morningTime);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleEveningToggle = async () => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setEvening(!eveningEnabled, eveningTime);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleMorningTime = async (time: string) => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setMorning(morningEnabled, time);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleEveningTime = async (time: string) => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setEvening(eveningEnabled, time);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleBedtimeToggle = async () => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setBedtime(!bedtimeEnabled, bedtimeTime);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleBedtimeTime = async (time: string) => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setBedtime(bedtimeEnabled, time);
    } finally {
      setReminderBusy(false);
    }
  };

  const handleAfterPrayerToggle = async () => {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      await setAfterPrayer(!afterPrayerEnabled);
    } finally {
      setReminderBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/">
            <button className="p-2 rounded-full hover:bg-muted transition-colors">
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex items-center gap-2 flex-1">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="font-arabic text-lg text-primary">الأذكار والأدعية</span>
          </div>
          <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-muted transition-colors">
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="bismillah-text text-3xl text-primary mb-2">الأذكار والأدعية</div>
          <p className="text-muted-foreground text-sm">
            حصن المسلم — أذكار الصباح والمساء والصلاة والنوم والأدعية اليومية
          </p>
        </div>

        {/* تذكيرا أذكار الصباح والمساء */}
        <div className="bg-card border border-border rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-5 h-5 text-primary" />
            <span className="font-arabic text-base text-foreground">تذكير الأذكار</span>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">✦ أذكار الصباح</span>
              <div className="flex items-center gap-2">
                {morningEnabled && (
                  <input
                    type="time"
                    value={morningTime}
                    onChange={(e) => handleMorningTime(e.target.value)}
                    disabled={reminderBusy}
                    className="bg-background border border-border rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    dir="ltr"
                  />
                )}
                <button
                  onClick={handleMorningToggle}
                  disabled={reminderBusy}
                  className={`relative w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${
                    morningEnabled ? "bg-primary" : "bg-muted-foreground/40 dark:bg-white/15 border border-border"
                  }`}
                  aria-label="تفعيل تذكير أذكار الصباح أو إيقافه"
                >
                  <span
                    className={`absolute top-0.5 w-6 h-6 rounded-full shadow transition-all ${
                      morningEnabled ? "right-0.5 bg-white" : "right-[calc(100%-1.625rem)] bg-muted-foreground/70 dark:bg-white/40"
                    }`}
                  />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">✦ أذكار المساء</span>
              <div className="flex items-center gap-2">
                {eveningEnabled && (
                  <input
                    type="time"
                    value={eveningTime}
                    onChange={(e) => handleEveningTime(e.target.value)}
                    disabled={reminderBusy}
                    className="bg-background border border-border rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    dir="ltr"
                  />
                )}
                <button
                  onClick={handleEveningToggle}
                  disabled={reminderBusy}
                  className={`relative w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${
                    eveningEnabled ? "bg-primary" : "bg-muted-foreground/40 dark:bg-white/15 border border-border"
                  }`}
                  aria-label="تفعيل تذكير أذكار المساء أو إيقافه"
                >
                  <span
                    className={`absolute top-0.5 w-6 h-6 rounded-full shadow transition-all ${
                      eveningEnabled ? "right-0.5 bg-white" : "right-[calc(100%-1.625rem)] bg-muted-foreground/70 dark:bg-white/40"
                    }`}
                  />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">✦ أذكار بعد كل صلاة</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">بعد الصلاة بـ ١٠ دقائق</span>
                <button
                  onClick={handleAfterPrayerToggle}
                  disabled={reminderBusy}
                  className={`relative w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${
                    afterPrayerEnabled ? "bg-primary" : "bg-muted-foreground/40 dark:bg-white/15 border border-border"
                  }`}
                  aria-label="تفعيل تذكير أذكار بعد الصلاة أو إيقافه"
                >
                  <span
                    className={`absolute top-0.5 w-6 h-6 rounded-full shadow transition-all ${
                      afterPrayerEnabled ? "right-0.5 bg-white" : "right-[calc(100%-1.625rem)] bg-muted-foreground/70 dark:bg-white/40"
                    }`}
                  />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">✦ أذكار النوم</span>
              <div className="flex items-center gap-2">
                {bedtimeEnabled && (
                  <input
                    type="time"
                    value={bedtimeTime}
                    onChange={(e) => handleBedtimeTime(e.target.value)}
                    disabled={reminderBusy}
                    className="bg-background border border-border rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    dir="ltr"
                  />
                )}
                <button
                  onClick={handleBedtimeToggle}
                  disabled={reminderBusy}
                  className={`relative w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${
                    bedtimeEnabled ? "bg-primary" : "bg-muted-foreground/40 dark:bg-white/15 border border-border"
                  }`}
                  aria-label="تفعيل تذكير أذكار النوم أو إيقافه"
                >
                  <span
                    className={`absolute top-0.5 w-6 h-6 rounded-full shadow transition-all ${
                      bedtimeEnabled ? "right-0.5 bg-white" : "right-[calc(100%-1.625rem)] bg-muted-foreground/70 dark:bg-white/40"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
          {status && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-3">{status}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ATHKAR_CATEGORIES.map((cat) => (
            <Link key={cat.id} href={`/athkar/${cat.id}`}>
              <div className={`rounded-3xl p-4 h-full cursor-pointer hover:shadow-lg transition-all surah-card ${colorMap[cat.color]}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl text-[#e8c766]">{cat.icon}</span>
                    <div>
                      <div className={`font-arabic text-lg mb-0.5 ${textColorMap[cat.color]}`}>{cat.name}</div>
                      <div className="text-xs text-muted-foreground">{cat.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${badgeColorMap[cat.color]}`}>
                      {cat.items.length} ذكر
                    </span>
                    <ChevronLeft className={`w-4 h-4 flex-shrink-0 ${textColorMap[cat.color]}`} />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
