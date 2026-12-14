/**
 * Tam ekran atmosfer: karanlık, odak dışı bir gece bahçesi.
 * Katmanlar: dikey renk geçişi → bulanık bitki siluetleri (fbm) →
 * odak dışı bokeh ışıkları (3 derinlik katmanı, paralaks) → çiçeğin arkasında sıcak hale →
 * vinyet → çok hafif film greni. Tek draw call, doku yok.
 */
export const atmosphereVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.99999, 1.0);
}
`;

export const atmosphereFragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uAspect;
uniform float uReveal;
uniform vec2 uParallax;
uniform vec3 uNight;
uniform vec3 uForest;
uniform vec3 uGold;
uniform vec3 uPetal;
varying vec2 vUv;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash22(vec2 p) { float n = hash21(p); return vec2(n, hash21(p + n)); }

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

// Odak dışı ışık diskleri: hafif parlak kenarlı yumuşak daireler
vec3 bokeh(vec2 p, float scale, float seed, float speed, vec2 par) {
  p = p * scale + par;
  p.y += uTime * speed;
  p.x += sin(uTime * 0.05 + seed) * 0.3;
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;
  vec2 h = hash22(cell + seed);
  if (h.x > 0.42) return vec3(0.0);
  vec2 c = (h - 0.5) * 0.6;
  float r = 0.12 + 0.18 * h.y;
  float d = length(f - c);
  float disk = smoothstep(r, r * 0.82, d);
  float ring = smoothstep(r, r * 0.9, d) - smoothstep(r * 0.9, r * 0.75, d);
  float twinkle = 0.65 + 0.35 * sin(uTime * (0.4 + h.y) + h.x * 30.0);
  vec3 tint = mix(uGold, uPetal, step(0.25, h.x)) ;
  tint = mix(tint, vec3(0.55, 0.75, 0.6), step(0.36, h.x));
  return tint * (disk * 0.55 + ring * 0.25) * twinkle;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);

  // Zemin geçişi: altta koyu orman yeşili, üstte gece
  vec3 col = mix(uForest * 0.95, uNight, smoothstep(-0.55, 0.45, p.y));

  // Bulanık bitki siluetleri: iki derinlik katmanı
  float f1 = fbm(vec2(p.x * 2.2 + uParallax.x * 0.15, p.y * 1.4 + uTime * 0.01));
  float shape1 = smoothstep(0.42, 0.75, f1 + (0.35 - p.y) * 0.45);
  col = mix(col, uForest * 1.25, shape1 * 0.5);
  float f2 = fbm(vec2(p.x * 3.4 + uParallax.x * 0.35 + 7.0, p.y * 2.1 - uTime * 0.006));
  float shape2 = smoothstep(0.5, 0.85, f2 + (0.0 - p.y) * 0.6);
  col = mix(col, uNight * 0.7, shape2 * 0.6);

  // Çiçeğin arkasında sıcak, yumuşak hale
  float halo = exp(-dot(p - vec2(0.0, 0.18), p - vec2(0.0, 0.18)) * 3.2);
  col += uGold * halo * 0.012 + uPetal * halo * 0.005;

  // Bokeh katmanları (uzak → yakın, artan paralaks)
  vec3 b = vec3(0.0);
  b += bokeh(p, 6.0, 1.0, 0.008, uParallax * 0.1) * 0.35;
  b += bokeh(p, 3.6, 7.0, 0.012, uParallax * 0.22) * 0.45;
  b += bokeh(p, 2.1, 13.0, 0.016, uParallax * 0.4) * 0.35;
  // Bokeh merkez bölgede biraz bastırılır: çiçek ön planda kalsın
  b *= 0.35 + 0.65 * smoothstep(0.08, 0.55, length(p - vec2(0.0, 0.1)));
  col += b * 0.05;

  // Vinyet
  float vig = smoothstep(1.25, 0.25, length(p * vec2(0.85, 1.0)));
  col *= mix(0.45, 1.0, vig);

  // Sinematik açılış
  col *= uReveal;

  // Film greni (bantlaşmayı da kırar)
  col += (hash21(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5) * 0.003;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;
