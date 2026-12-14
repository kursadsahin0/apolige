import { ARC_GLSL, HASH_GLSL } from "./deformMaterial";

/**
 * Gül taç yaprağı.
 * Her yaprak bir instance: aPetal = (azimut, katman 0=iç..1=dış, tohum, -).
 * Kapalı tomurcukta yapraklar eksene sarılı bir silindir kabuğu gibidir;
 * açıldıkça dışa yatar, çanaklaşır, uçları ve kenarları geriye kıvrılır.
 * Dış yapraklar önce, iç yapraklar en son ve daha az açılır — gerçek gül gibi.
 */
export const petalVertex = /* glsl */ `
uniform float uBloom;
uniform float uTime;
uniform vec2 uWind;
attribute vec4 aPetal;
${HASH_GLSL}
${ARC_GLSL}

// Ters yumurta (obovate) biçimli yaprak: dar taban, geniş yuvarlak tepe.
float petalWidth(float v) {
  float body = 0.16 + 0.84 * sin(1.5707963 * clamp(v / 0.62, 0.0, 1.0));
  float top = clamp((v - 0.62) / 0.38, 0.0, 1.0) * 0.985;
  return body * pow(max(1.0 - pow(top, 3.2), 0.0), 0.42);
}

vec3 deform(vec2 uv) {
  float azimuth = aPetal.x;
  float layer = aPetal.y;
  float seed = aPetal.z;

  // Dıştan içe açılma: her yaprağın kendi zaman penceresi.
  float start = (1.0 - layer) * 0.5 + seed * 0.06;
  float open = smoothstep(start, start + 0.5, uBloom);
  vData = vec4(layer, open, seed, 0.0);

  float lw = pow(layer, 0.75);
  // Kapalıyken iç yapraklar kısa kalır: tomurcuğun tepesini dış yapraklar örter
  float L = mix(0.30, 0.60, lw) * (0.93 + 0.14 * seed) * mix(mix(0.62, 1.0, layer), 1.0, open);
  float W = mix(0.26, 0.62, lw) * (0.94 + 0.12 * hash11(seed * 91.0));

  // Kapalı tomurcuk silindiri yarıçapı
  float rc = mix(0.045, 0.125, layer);

  // Kapalı (c) ve açık (o) şekil parametreleri
  float alphaC = mix(0.04, 0.24, layer);
  float alphaO = mix(0.2, 1.22, pow(layer, 1.1)) + (seed - 0.5) * 0.12;
  float k1C = mix(-1.1, -1.35, layer);
  float k1O = mix(-3.4, -0.9, layer);
  float k2O = mix(-0.6, 1.9, smoothstep(0.4, 1.0, layer));
  float cupO = mix(1.0 / 0.075, 3.0, pow(layer, 0.8));
  float rollO = mix(0.0, 0.12, smoothstep(0.4, 1.0, layer));

  // Yaşayan çiçek: rüzgârda hafif titreşim
  float flutter = sin(uTime * 1.7 + seed * 40.0 + azimuth * 2.0) * 0.018
                + sin(uTime * 0.63 + seed * 13.0) * 0.012;
  float windPush = dot(uWind, vec2(cos(azimuth), sin(azimuth))) * 0.08;

  float alpha = mix(alphaC, alphaO, open) + (flutter + windPush) * open * (0.3 + layer);
  float k1 = mix(k1C, k1O, open);
  float k2 = mix(k1C, k2O, open);
  float roll = rollO * open;

  float v = uv.y;
  // Tepedeki hafif çentik
  float notch = 0.035 * exp(-uv.x * uv.x * 60.0) * smoothstep(0.8, 1.0, v);
  float t = v * L * (1.0 - notch);
  float s = uv.x * petalWidth(v) * W;

  vec3 sp = spine(alpha, k1, k2, 0.58 * L, t);
  float a = sp.z;
  vec2 inward = vec2(-cos(a), sin(a)); // (out, up) düzleminde eksene doğru normal

  // Kapalıyken kesit eksene eşmerkezli sarılır: eğrilik = 1 / yerel yarıçap
  // (yarım açıklık ~2.3 rad ile sınırlı, böylece yaprak kendi üstüne kapanmaz).
  float localR = max(rc + sp.x, 0.015);
  float halfW = 0.5 * W * petalWidth(v) + 1e-4;
  float cup = mix(min(1.0 / localR, 2.3 / halfW), cupO, open);

  // Enine çanaklaşma (silindirik büküm)
  float side = sin(cup * s) / cup;
  float off = (1.0 - cos(cup * s)) / cup;
  // Kenarların geriye kıvrılması ve hafif dalgalanma
  float edge = abs(uv.x) * 2.0;
  off -= roll * smoothstep(0.45, 1.0, v) * edge * edge * W;
  off += sin(uv.x * 6.0 + seed * 31.0 + v * 3.0) * smoothstep(0.55, 1.0, v) * W * 0.03 * (0.4 + open);

  float outD = rc + sp.x + inward.x * off;
  float up = mix(0.035, 0.0, layer) * open + sp.y + inward.y * off;

  vec2 dir = vec2(cos(azimuth), sin(azimuth));
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 xz = dir * outD + perp * side;
  return vec3(xz.x, up, xz.y);
}
`;

export const petalFragment = /* glsl */ `
uniform vec3 uPetal;
uniform vec3 uPetalLight;
uniform vec3 uPetalDeep;
uniform vec3 uBaseColor;
uniform float uHover;
${HASH_GLSL}

bool surfaceDiscard(vec2 uv, vec4 data) { return false; }

vec3 surfaceColor(vec2 uv, vec4 data, bool front) {
  float layer = data.x;
  float open = data.y;
  float seed = data.z;
  float v = uv.y;
  float edge = abs(uv.x) * 2.0;

  // Gövde rengi: içte daha derin, dışta daha açık pembe
  vec3 col = mix(uPetalDeep, uPetal, smoothstep(0.0, 0.8, layer) * 0.75 + 0.15);
  // Tabanda sıcak krem / altın geçiş
  col = mix(uBaseColor, col, smoothstep(0.02, 0.32, v));
  // Kenar ve tepede açık pembe
  float rimMix = smoothstep(0.55, 1.0, max(v, edge * 0.9)) * 0.75;
  col = mix(col, uPetalLight, rimMix);

  // Yelpaze damarlar (çok ince)
  float ang = atan(uv.x * 2.0, v + 0.08);
  float vein = 1.0 - smoothstep(0.0, 0.18, abs(fract(ang * 9.0 + seed * 3.0) - 0.5));
  col *= 1.0 - vein * 0.035 * smoothstep(0.1, 0.6, v);

  // Hafif lekelenme / doğal düzensizlik
  col *= 0.96 + 0.08 * hash11(floor(v * 7.0) + seed * 17.0) * smoothstep(0.3, 1.0, v);

  // Dış yüz (yaprağın sırtı) biraz daha soluk
  if (!front) col = mix(col, uPetalLight, 0.22);

  // Ucuz ortam kapaması: taban ve iç katmanlar karanlıkta
  float ao = mix(0.55, 1.0, smoothstep(0.0, 0.5, v));
  ao *= mix(0.7, 1.0, layer);
  // Gölgeler griye değil, koyu gül tonuna kayar (ışığın yaprak içinde saçılması)
  col *= mix(vec3(0.78, 0.42, 0.5), vec3(1.0), ao);

  return col * (1.0 + uHover * 0.12);
}

float surfaceGlow(vec2 uv, vec4 data) {
  return 0.10 + 0.08 * smoothstep(0.5, 1.0, uv.y);
}
`;
