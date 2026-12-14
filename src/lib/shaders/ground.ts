/** Toprak: sis içinde kaybolan karanlık, nemli toprak; çiçeğin altında sıcak ışık havuzu. */
export const groundVertex = /* glsl */ `
varying vec2 vPos;
varying vec3 vWorld;
void main() {
  vPos = position.xy;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const groundFragment = /* glsl */ `
uniform float uReveal;
uniform float uGlow;
uniform vec3 uSoil;
uniform vec3 uMoss;
uniform vec3 uGold;
varying vec2 vPos;
varying vec3 vWorld;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}

void main() {
  float r = length(vPos);
  float n = noise(vPos * 6.0) * 0.6 + noise(vPos * 23.0) * 0.4;
  vec3 col = mix(uSoil, uMoss, smoothstep(0.35, 0.75, noise(vPos * 2.5 + 3.0)));
  col *= (0.55 + 0.4 * n) * mix(1.0, 0.4, smoothstep(0.4, 1.6, r));
  // Çiçekten düşen sıcak ışık
  col += uGold * exp(-r * r * 2.2) * 0.015 * uGlow;
  // Merkezden uzaklaştıkça sis içinde kaybolur
  float a = smoothstep(1.7, 0.15, r) * uReveal;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;
