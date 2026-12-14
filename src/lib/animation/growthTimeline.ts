import gsap from "gsap";
import type { PlantState } from "@/lib/plantState";

/**
 * Büyüme koreografisi — tüm aşamalar tek bir GSAP zaman çizelgesinde.
 * Her aşama bir öncekinin içine hafifçe taşar; böylece hareket hiç durmaz,
 * ama hiçbir şey de acele etmez. Süreler saniye cinsindendir.
 *
 *  0.0  sinematik açılış (arka plan, ışık)
 *  0.8  ortam ışık parçacıkları
 *  1.6  kamera topraktan yukarı süzülmeye başlar
 *  2.0  gövde büyür
 *  4.2  yapraklar sırayla açılır (gövde onlara ulaştıkça)
 *  7.6  tomurcuk oluşur
 *  9.8  taç yapraklar dıştan içe açılır
 */
export const PHASES = {
  reveal: { at: 0, duration: 3, ease: "power2.inOut" },
  ambient: { at: 0.8, duration: 3.2, ease: "sine.inOut" },
  camera: { at: 1.6, duration: 11.5, ease: "sine.inOut" },
  stem: { at: 2.0, duration: 6.2, ease: "sine.inOut" },
  leaves: { at: 4.2, duration: 6.4, ease: "none" },
  bud: { at: 7.6, duration: 3.0, ease: "power2.out" },
  bloom: { at: 9.8, duration: 8.5, ease: "sine.inOut" },
} as const satisfies Partial<Record<keyof PlantState, { at: number; duration: number; ease: string }>>;

export type Phase = keyof typeof PHASES;

/** Zaman çizelgesinin içine yerleştirilen etiket: çiçek tamamen açıldı. */
export const BLOOMED_LABEL = "bloomed";

export function createGrowthTimeline(state: PlantState): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true });

  (Object.keys(PHASES) as Phase[]).forEach((key) => {
    const { at, duration, ease } = PHASES[key];
    tl.fromTo(state, { [key]: 0 }, { [key]: 1, duration, ease, immediateRender: true }, at);
  });

  tl.addLabel(BLOOMED_LABEL, PHASES.bloom.at + PHASES.bloom.duration);
  return tl;
}
