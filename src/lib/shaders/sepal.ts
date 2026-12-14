import { ARC_GLSL, HASH_GLSL } from "./deformMaterial";

/**
 * Çanak yapraklar (sepal): tomurcuğu saran ince, sivri yeşil yapraklar.
 * Çiçek açıldıkça aşağıya doğru geriye kıvrılırlar.
 */
export const sepalVertex = /* glsl */ `
uniform float uBloom;
uniform float uTime;
attribute vec4 aPetal;
${HASH_GLSL}
${ARC_GLSL}

float sepalWidth(float v) {
  float vv = min(v, 0.985);
  return (0.32 + 0.68 * sin(1.5707963 * clamp(vv / 0.28, 0.0, 1.0))) * pow(1.0 - vv, 0.85);
}

vec3 deform(vec2 uv) {
  float azimuth = aPetal.x;
  float seed = aPetal.z;
  float open = smoothstep(0.0, 0.45, uBloom);
  vData = vec4(0.0, open, seed, 0.0);

  float L = 0.44 * (0.9 + 0.2 * seed);
  float W = 0.17;
  float rc = 0.14;

  float alpha = mix(0.12, 2.05 + (seed - 0.5) * 0.3, open) + sin(uTime * 1.1 + seed * 20.0) * 0.01;
  float k1 = mix(-1.6, -0.6, open);
  float k2 = mix(-1.6, 2.8, open);
  float cup = mix(1.0 / rc, 5.0, open);

  float t = uv.y * L;
  float s = uv.x * sepalWidth(uv.y) * W;
  vec3 sp = spine(alpha, k1, k2, 0.45 * L, t);
  vec2 inward = vec2(-cos(sp.z), sin(sp.z));
  float side = sin(cup * s) / cup;
  float off = (1.0 - cos(cup * s)) / cup;

  float outD = rc * 0.82 + sp.x + inward.x * off;
  float up = -0.02 + sp.y + inward.y * off;
  vec2 dir = vec2(cos(azimuth), sin(azimuth));
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 xz = dir * outD + perp * side;
  return vec3(xz.x, up, xz.y);
}
`;

export const sepalFragment = /* glsl */ `
uniform vec3 uLeaf;
uniform vec3 uLeafDark;
${HASH_GLSL}

bool surfaceDiscard(vec2 uv, vec4 data) { return false; }

vec3 surfaceColor(vec2 uv, vec4 data, bool front) {
  float edge = abs(uv.x) * 2.0;
  vec3 col = mix(uLeafDark, uLeaf, 0.35 + 0.4 * uv.y);
  // Orta damar
  col *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.12, edge));
  // İç yüz tüylü ve daha soluk
  if (!front) col = mix(col, vec3(0.72, 0.78, 0.62), 0.25);
  // Kenarlar hafif kırmızımsı (genç gül çanakları gibi)
  col = mix(col, vec3(0.42, 0.18, 0.14), smoothstep(0.75, 1.0, edge) * 0.35);
  return col * mix(0.55, 1.0, smoothstep(0.0, 0.3, uv.y));
}

float surfaceGlow(vec2 uv, vec4 data) { return 0.06; }
`;
