import { useEffect, useState } from "react";
import type { HeroSceneId } from "@/lib/heroDaily";

/**
 * صور ودجت آية اليوم (1.0.139): صور حقيقية مرخّصة من ويكيميديا
 * كومنز — ليست رسومًا ولا صور ذكاء اصطناعي — مضمّنة في التطبيق
 * فتعمل دون إنترنت. قُصّت كلها بنسبة واحدة ووُحّدت ألوانها،
 * وفوقها تدرّج زمردي خفيف عند الحواف حتى تذوب الصورة في خلفية
 * القوس ولا تبدو ملصقة عليه. كل صورة وحدة مستقلة تُحمَّل عند
 * الحاجة فقط فلا تثقل بدء التشغيل. المصدر والترخيص والمصوّر
 * لكل صورة في src/assets/hero-photos/ATTRIBUTION.md.
 */
const LOADERS: Record<HeroSceneId, () => Promise<{ default: string }>> = {
  "mosque-sunset": () => import("@/assets/hero-photos-data/mosque-sunset"),
  kaaba: () => import("@/assets/hero-photos-data/kaaba"),
  "green-dome": () => import("@/assets/hero-photos-data/green-dome"),
  mushaf: () => import("@/assets/hero-photos-data/mushaf"),
  lantern: () => import("@/assets/hero-photos-data/lantern"),
  "crescent-stars": () => import("@/assets/hero-photos-data/crescent-stars"),
  geometric: () => import("@/assets/hero-photos-data/geometric"),
  "desert-palm": () => import("@/assets/hero-photos-data/desert-palm"),
  "sea-horizon": () => import("@/assets/hero-photos-data/sea-horizon"),
  "mountain-dawn": () => import("@/assets/hero-photos-data/mountain-dawn"),
  olive: () => import("@/assets/hero-photos-data/olive"),
  beads: () => import("@/assets/hero-photos-data/beads"),
  minaret: () => import("@/assets/hero-photos-data/minaret"),
  "arch-window": () => import("@/assets/hero-photos-data/arch-window"),
  "mosque-night": () => import("@/assets/hero-photos-data/mosque-night"),
  "dunes-moon": () => import("@/assets/hero-photos-data/dunes-moon"),
};

const cache = new Map<HeroSceneId, string>();

/** هل الصورة ليلية/داكنة؟ (يبقى للتوافق مع منطق الودجت). */
export const HERO_SCENE_DARK: Record<HeroSceneId, boolean> = {
  "mosque-sunset": false,
  kaaba: false,
  "green-dome": false,
  mushaf: false,
  lantern: true,
  "crescent-stars": true,
  geometric: true,
  "desert-palm": false,
  "sea-horizon": false,
  "mountain-dawn": false,
  olive: false,
  beads: false,
  minaret: false,
  "arch-window": false,
  "mosque-night": true,
  "dunes-moon": false,
};

export function HeroSceneArt({ id }: { id: HeroSceneId; uid?: string }) {
  const [src, setSrc] = useState<string | null>(() => cache.get(id) ?? null);
  useEffect(() => {
    let alive = true;
    const hit = cache.get(id);
    if (hit) {
      setSrc(hit);
      return;
    }
    LOADERS[id]()
      .then((m) => {
        cache.set(id, m.default);
        if (alive) setSrc(m.default);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id]);
  return (
    <span
      className="absolute inset-0 block bg-gradient-to-b from-[#0B6B57] to-[#01493E]"
      data-hero-scene={id}
      aria-hidden="true"
    >
      {src && (
        <img
          src={src}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      {/* تدرّج زمردي يذيب حواف الصورة في خلفية القوس */}
      <span className="hero-photo-blend absolute inset-0" />
    </span>
  );
}
