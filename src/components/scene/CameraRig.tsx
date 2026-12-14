"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { SceneProps } from "./types";

/** Çiçeğin her ekrana sığması için gereken minimum görünür alan (dünya birimi). */
const MIN_VISIBLE_WIDTH = 2.3;
const MIN_VISIBLE_HEIGHT = 3.1;

/** Kamera yolculuğunun başı (toprak, yakın, alçak) ve sonu (çiçeğe yukarıdan bakış). */
const START = { targetY: -1.3, lift: 0.45, distScale: 0.62, orbit: -0.42 };
const END = { targetY: -0.1, lift: 1.15, distScale: 1.0, orbit: 0 };

/** Gövde ucunun yaklaşık yüksekliği (gövde dibi + büyüme × boy). Kamera ucu kadrajda tutar. */
const STEM_BASE_Y = -1.78;
const STEM_LENGTH = 2.4;

/**
 * Sinematik kamera:
 *  - state.camera 0 → 1 boyunca topraktan yükselir, büyüyen gövdeyi izler ve hafif bir yay çizerek
 *    son kadraja oturur (hep aynı hedefe bakan "crane + orbit" hareketi).
 *  - Mesafe, ekran oranına göre çiçeğin hem enine hem boyuna sığacağı şekilde hesaplanır.
 *  - İmleç / dokunma ile çok hafif paralaks.
 */
export function CameraRig({ state, pointer, zoom = 1 }: SceneProps & { zoom?: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const look = useMemo(() => new THREE.Vector3(), []);
  const smooth = useMemo(() => new THREE.Vector2(), []);
  const follow = useMemo(() => ({ y: START.targetY }), []);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distH = MIN_VISIBLE_HEIGHT / 2 / Math.tan(halfFov);
    const distW = MIN_VISIBLE_WIDTH / 2 / (Math.tan(halfFov) * aspect);
    const baseDist = Math.max(distH, distW) / zoom;

    const c = state.camera;
    const lerp = THREE.MathUtils.lerp;
    const dist = baseDist * lerp(START.distScale, END.distScale, c);
    const orbit = lerp(START.orbit, END.orbit, c);

    // Hedef: zaman çizelgesindeki yol, ama büyüyen uç her zaman kadrajın üst yarısında kalır.
    const halfVisible = Math.tan(halfFov) * dist;
    const tipY = STEM_BASE_Y + STEM_LENGTH * state.stem;
    const desired = Math.min(Math.max(lerp(START.targetY, END.targetY, c), tipY - halfVisible * 0.3), END.targetY);
    follow.y = THREE.MathUtils.damp(follow.y, desired, 2.2, delta);
    const targetY = zoom > 1 ? 0.5 : follow.y;
    const height = targetY + lerp(START.lift, END.lift, c);

    // Paralaks çiçek açıldıkça biraz artar: sahne "yaşamaya" başlar
    smooth.lerp(pointer.current, 0.035);
    const par = 0.4 + 0.6 * c;

    camera.position.set(
      Math.sin(orbit) * dist + smooth.x * 0.25 * par,
      height + smooth.y * 0.12 * par,
      Math.cos(orbit) * dist,
    );
    look.set(0, targetY, 0);
    camera.lookAt(look);
  });

  return null;
}
