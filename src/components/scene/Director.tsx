"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { createGrowthTimeline } from "@/lib/animation/growthTimeline";
import type { PlantState } from "@/lib/plantState";

export interface DirectorProps {
  state: PlantState;
  /** false ise zaman çizelgesi oluşturulmaz (ör. debug'da durağan inceleme). */
  enabled: boolean;
  /** Oynatma hızı çarpanı (yalnızca geliştirme kontrolü için). */
  speed?: number;
  onTimeline?: (tl: gsap.core.Timeline | null) => void;
}

/**
 * Sahnenin "yönetmeni": büyüme zaman çizelgesini kurar ve başlatır.
 * Başlamadan önce tüm materyaller GPU'da derlenir ve bir kare beklenir —
 * böylece açılış hiçbir zaman takılmaz ya da yarım çizilmiş görünmez.
 */
export function Director({ state, enabled, speed = 1, onTimeline }: DirectorProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    if (!enabled) return;
    const tl = createGrowthTimeline(state).timeScale(speed);
    let cancelled = false;
    let raf = 0;

    const start = () => {
      if (cancelled) return;
      raf = requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && tl.play(0)));
    };
    gl.compileAsync(scene, camera).then(start, start);
    onTimeline?.(tl);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      tl.kill();
      onTimeline?.(null);
    };
  }, [enabled, speed, state, gl, scene, camera, onTimeline]);

  return null;
}
