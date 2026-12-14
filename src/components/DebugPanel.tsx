"use client";

import { useEffect, useState } from "react";
import type { PlantState } from "@/lib/plantState";

const KEYS = ["reveal", "ambient", "camera", "stem", "leaves", "bud", "bloom"] as const satisfies readonly (keyof PlantState)[];
type Key = (typeof KEYS)[number];

const snapshot = (state: PlantState) => Object.fromEntries(KEYS.map((k) => [k, state[k]])) as Record<Key, number>;

/** Geliştirme paneli (?debug). `live` iken animasyonun canlı değerlerini gösterir. */
export function DebugPanel({ state, live }: { state: PlantState; live: boolean }) {
  const [values, setValues] = useState(() => snapshot(state));

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setValues(snapshot(state)), 150);
    return () => window.clearInterval(id);
  }, [live, state]);

  return (
    <div className="fixed right-3 top-3 z-50 w-56 rounded-lg bg-black/60 p-3 font-mono text-[11px] text-white/80 backdrop-blur">
      {KEYS.map((k) => (
        <label key={k} className="mb-1 flex items-center gap-2">
          <span className="w-14">{k}</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={values[k]}
            disabled={live}
            className="flex-1"
            onChange={(e) => {
              const v = Number(e.target.value);
              state[k] = v;
              setValues((prev) => ({ ...prev, [k]: v }));
            }}
          />
          <span className="w-8 text-right">{values[k].toFixed(2)}</span>
        </label>
      ))}
    </div>
  );
}
