"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { palette } from "@/config/palette";
import { groundFragment, groundVertex } from "@/lib/shaders/ground";
import type { SceneProps } from "./types";

export const GROUND_Y = -1.6;

export function Ground({ state }: Pick<SceneProps, "state">) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVertex,
        fragmentShader: groundFragment,
        transparent: true,
        // Derinlik yazar: gövdenin toprak altında kalan dibi gizlenir
        depthWrite: true,
        uniforms: {
          uReveal: { value: 1 },
          uGlow: { value: 0 },
          uSoil: { value: new THREE.Color("#120F0C") },
          uMoss: { value: new THREE.Color(palette.forest) },
          uGold: { value: new THREE.Color(palette.gold) },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    material.uniforms.uReveal.value = state.reveal;
    material.uniforms.uGlow.value = state.bloom;
  });

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={GROUND_Y + 0.005} material={material} renderOrder={-10}>
      <circleGeometry args={[2.6, 48]} />
    </mesh>
  );
}
