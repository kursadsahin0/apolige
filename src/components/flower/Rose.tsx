"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { createRose, QUALITY_HIGH, QUALITY_LOW } from "@/lib/rose/rose";
import type { SceneProps } from "@/components/scene/types";

/** Prosedürel gül — Three.js nesnesini R3F sahnesine bağlar ve her kare günceller. */
export function Rose({ state, mobile }: Pick<SceneProps, "state"> & { mobile: boolean }) {
  const rose = useMemo(() => createRose(mobile ? QUALITY_LOW : QUALITY_HIGH), [mobile]);
  useEffect(() => () => rose.dispose(), [rose]);

  useFrame(({ clock }) => rose.update(state, clock.elapsedTime));

  return <primitive object={rose.root} />;
}
