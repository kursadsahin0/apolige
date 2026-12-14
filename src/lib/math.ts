/** Deterministik rastgele sayı üreteci (mulberry32): her yüklemede aynı çiçek. */
export function createRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** a ile b arasında x'in 0..1'e normalize edilmiş, kırpılmış hâli. */
export const progress = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));

export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
