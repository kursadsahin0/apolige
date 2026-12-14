import type { MutableRefObject } from "react";
import type * as THREE from "three";
import type { PlantState } from "@/lib/plantState";

/** Sahne bileşenlerinin ortak girdileri. */
export interface SceneProps {
  /** GSAP tarafından sürülen mutable büyüme durumu. */
  state: PlantState;
  /** Normalize edilmiş imleç / dokunma konumu (-1..1). */
  pointer: MutableRefObject<THREE.Vector2>;
}

export interface Quality {
  mobile: boolean;
  particles: number;
  /** Yalnızca debug: kamera yakınlaştırma. */
  zoom?: number;
}
