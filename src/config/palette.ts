/** Projenin renk paleti — tek kaynak. Shader'lar ve CSS buradan beslenir. */
export const palette = {
  night: "#080B12",
  forest: "#10251B",
  leaf: "#4D7951",
  petal: "#F3A6B7",
  petalLight: "#F9D4DD",
  gold: "#F5D99A",
} as const;

export type PaletteKey = keyof typeof palette;
