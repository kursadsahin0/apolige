"use client";

import { palette } from "@/config/palette";

/**
 * Üç noktalı sinematik ışık: sıcak ana ışık (önden-yukarıdan), pembe arka kontur ışığı
 * (taç yaprak kenarlarında ışık geçirgenliğini öne çıkarır) ve serin ortam dolgusu.
 * Gölge haritası yok — derinlik shader içi ortam kapamasıyla sağlanır (GPU dostu).
 */
export function Lights() {
  return (
    <>
      <hemisphereLight args={["#6E5C72", palette.forest, 1.3]} />
      <directionalLight position={[1.8, 3.6, 3.4]} intensity={2.8} color="#FFE6C4" />
      <directionalLight position={[-2.5, 0.8, 2.5]} intensity={0.6} color="#FFD0DA" />
      <directionalLight position={[-2.6, 1.6, -3.2]} intensity={3.2} color={palette.petalLight} />
      <directionalLight position={[0.5, -1.5, 2.5]} intensity={0.35} color={palette.gold} />
    </>
  );
}
