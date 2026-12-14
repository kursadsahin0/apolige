import { ARC_GLSL, HASH_GLSL } from "./deformMaterial";

/**
 * Gül yaprakçığı (leaflet): yumurtamsı, sivri uçlu, testere dişli kenar.
 * Açılırken orta damar boyunca katlı ve kıvrık hâlden düzleşir.
 * Yerel eksen: +X yaprak boyu, +Y üst yüz, Z enine.
 * Instance verisi: aLeaf = (tohum, gecikme, -, -); yerleşim instanceMatrix ile.
 */
export const leafVertex = /* glsl */ `
uniform float uUnfold;
uniform float uTime;
uniform vec2 uWind;
attribute vec4 aLeaf;
${HASH_GLSL}
${ARC_GLSL}

float leafWidth(float v) {
  float vv = min(v, 0.99);
  return pow(sin(3.14159265 * pow(vv, 0.78)), 0.85) * 1.1;
}

vec3 deform(vec2 uv) {
  float seed = aLeaf.x;
  float delay = aLeaf.y;
  float u = smoothstep(delay, delay + 0.6, uUnfold);
  vData = vec4(u, seed, 0.0, 0.0);

  float L = 1.0;
  float W = 0.56;
  float fold = mix(1.2, 0.16 + seed * 0.1, u);
  float a0 = mix(0.35, 1.32, u);
  float k = mix(-3.2, 0.7 + seed * 0.3, u);

  float t = uv.y * L;
  float s = uv.x * leafWidth(uv.y) * W;
  vec3 sp = spine(a0, k, k, L, t);
  vec2 nrm = vec2(-cos(sp.z), sin(sp.z));

  // Orta damardan V katlanma + hafif çanaklaşma + kenar dalgası
  float across = s * cos(fold);
  float lift = abs(s) * sin(fold) + 0.35 * s * s;
  lift += sin(uv.y * 9.0 + seed * 12.0) * abs(uv.x) * 0.03;

  // Rüzgârda yaprak ucu titreşimi
  lift += (sin(uTime * 2.3 + seed * 30.0) * 0.02 + uWind.x * 0.05) * uv.y * uv.y * u;

  float x = sp.x + nrm.x * lift;
  float y = sp.y + nrm.y * lift;
  return vec3(x, y, across);
}
`;

export const leafFragment = /* glsl */ `
uniform vec3 uLeaf;
uniform vec3 uLeafDark;
uniform vec3 uLeafYoung;
${HASH_GLSL}

bool surfaceDiscard(vec2 uv, vec4 data) {
  // Testere dişli kenar: dişler uca doğru bakar
  float tooth = fract(uv.y * 17.0 + data.y);
  float cut = 0.1 * tooth * smoothstep(0.08, 0.3, uv.y) * (1.0 - smoothstep(0.9, 1.0, uv.y));
  return abs(uv.x) * 2.0 > (1.0 - cut) / 1.1;
}

vec3 surfaceColor(vec2 uv, vec4 data, bool front) {
  float unfold = data.x;
  float seed = data.y;
  float ax = abs(uv.x) * 2.0;

  vec3 col = mix(uLeafDark, uLeaf, 0.55 + 0.25 * sin(uv.y * 3.0 + seed * 5.0));
  // Genç yapraklar bronz-kırmızımsı tonla başlar
  col = mix(uLeafYoung, col, smoothstep(0.05, 0.6, unfold));

  // Orta damar + yan damarlar
  float mid = 1.0 - smoothstep(0.0, 0.05, ax);
  float sec = abs(fract((uv.y - ax * 0.42) * 8.0) - 0.5);
  float secLine = (1.0 - smoothstep(0.0, 0.07, sec)) * smoothstep(0.04, 0.2, ax) * (1.0 - ax * 0.7);
  float veins = max(mid, secLine * 0.55);
  // Damar arası doku: hafif kabarık lamina
  float cell = smoothstep(0.0, 0.5, sec) * 0.06;

  if (front) {
    col = mix(col, col * 1.45 + vec3(0.03, 0.05, 0.0), veins * 0.5);
    col *= 1.0 - cell;
  } else {
    col = mix(col, vec3(0.42, 0.52, 0.36), 0.22);
    col = mix(col, col * 1.25, veins * 0.6);
  }
  // Kenara doğru hafif kararma
  col *= mix(1.0, 0.78, smoothstep(0.6, 1.0, ax));
  return col;
}

float surfaceGlow(vec2 uv, vec4 data) { return 0.09; }
`;
