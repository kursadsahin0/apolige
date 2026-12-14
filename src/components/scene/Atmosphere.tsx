"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { palette } from "@/config/palette";
import { atmosphereFragment, atmosphereVertex } from "@/lib/shaders/atmosphere";
import type { SceneProps } from "./types";

/** Tam ekran atmosfer katmanı — her şeyin arkasında, derinlik yazmadan çizilir. */
export function Atmosphere({ state, pointer }: SceneProps) {
  const size = useThree((s) => s.size);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uTime: { value: 0 },
          uAspect: { value: 1 },
          uReveal: { value: 1 },
          uParallax: { value: new THREE.Vector2() },
          uNight: { value: new THREE.Color(palette.night) },
          uForest: { value: new THREE.Color(palette.forest) },
          uGold: { value: new THREE.Color(palette.gold) },
          uPetal: { value: new THREE.Color(palette.petal) },
        },
      }),
    [],
  );

  useFrame(({ clock }) => {
    const u = material.uniforms;
    u.uTime.value = clock.elapsedTime;
    u.uAspect.value = size.width / size.height;
    u.uReveal.value = state.reveal;
    (u.uParallax.value as THREE.Vector2).lerp(pointer.current, 0.04);
  });

  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
