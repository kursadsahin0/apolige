"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { palette } from "@/config/palette";
import { createRandom } from "@/lib/math";
import { particlesFragment, particlesVertex } from "@/lib/shaders/particles";
import type { SceneProps } from "./types";

const HEIGHT = 5;

/** Sahnede süzülen altın ışık tozları (alan derinliği ile). */
export function AmbientParticles({ state, count }: Pick<SceneProps, "state"> & { count: number }) {
  const dpr = useThree((s) => s.viewport.dpr);

  const { geometry, material } = useMemo(() => {
    const rand = createRandom(9);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 7;
      pos[i * 3 + 1] = (rand() - 0.5) * HEIGHT;
      pos[i * 3 + 2] = -3.5 + rand() * 5.5;
      for (let k = 0; k < 4; k++) seed[i * 4 + k] = rand();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    const material = new THREE.ShaderMaterial({
      vertexShader: particlesVertex,
      fragmentShader: particlesFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uSize: { value: 26 },
        uFocus: { value: 5.2 },
        uHeight: { value: HEIGHT },
        uOpacity: { value: 0 },
        uColorA: { value: new THREE.Color(palette.gold) },
        uColorB: { value: new THREE.Color(palette.petalLight) },
      },
    });
    return { geometry, material };
  }, [count]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uPixelRatio.value = dpr;
    material.uniforms.uOpacity.value = state.ambient * 0.85;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
