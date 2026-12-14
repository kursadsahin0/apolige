"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { palette } from "@/config/palette";
import { createPlantState, type PlantState } from "@/lib/plantState";
import { Scene } from "./scene/Scene";
import type { Quality } from "./scene/types";
import { DebugPanel } from "./DebugPanel";

/** Çalışma ayarları. URL parametreleri yalnızca geliştirme içindir:
 *  ?debug            → durağan, tam açmış çiçek + aşama kaydırıcıları
 *  ?debug&play       → animasyon oynar, panel canlı değerleri gösterir
 *  &speed=3 &zoom=2  → oynatma hızı / yakın kamera */
interface Settings {
  quality: Quality;
  debug: boolean;
  animate: boolean;
  speed: number;
}

function readSettings(): Settings {
  const params = new URLSearchParams(window.location.search);
  const debug = params.has("debug");
  const mobile =
    window.matchMedia("(pointer: coarse)").matches || Math.min(window.innerWidth, window.innerHeight) < 600;
  const num = (key: string) => (debug && Number(params.get(key))) || 1;
  return {
    quality: { mobile, particles: mobile ? 90 : 190, zoom: num("zoom") },
    debug,
    animate: !debug || params.has("play"),
    speed: num("speed"),
  };
}

declare global {
  interface Window {
    /** Yalnızca ?debug: zaman çizelgesini konsoldan kontrol etmek için. */
    __growth?: gsap.core.Timeline | null;
  }
}

const exposeTimeline = (tl: gsap.core.Timeline | null) => {
  window.__growth = tl;
};

export default function Experience() {
  const pointer = useRef(new THREE.Vector2());
  const [setup, setSetup] = useState<{ settings: Settings; state: PlantState } | null>(null);

  useEffect(() => {
    const settings = readSettings();
    setSetup({ settings, state: createPlantState(!settings.animate) });

    const onMove = (e: PointerEvent) => {
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  if (!setup) return null;
  const { settings, state } = setup;

  return (
    <>
      <Canvas
        className="!fixed inset-0"
        dpr={settings.quality.mobile ? [1, 1.5] : [1, 2]}
        camera={{ fov: 35, near: 0.1, far: 40, position: [0, 0.25, 6] }}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
        onCreated={({ gl }) => gl.setClearColor(palette.night)}
      >
        <Scene
          state={state}
          pointer={pointer}
          quality={settings.quality}
          animate={settings.animate}
          speed={settings.speed}
          onTimeline={settings.debug ? exposeTimeline : undefined}
        />
      </Canvas>
      {settings.debug && <DebugPanel state={state} live={settings.animate} />}
    </>
  );
}
