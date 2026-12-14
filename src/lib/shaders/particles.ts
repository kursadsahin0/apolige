/**
 * Yüzen ışık parçacıkları — yapay alan derinliği (depth of field) ile:
 * odak düzleminden uzaklaştıkça parçacık büyür, yumuşar ve solar (bokeh).
 */
export const particlesVertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uFocus;
uniform float uHeight;
attribute vec4 aSeed;
varying float vAlpha;
varying float vBlur;
varying float vTint;

void main() {
  vec3 p = position;
  // Yavaş yükselme, sarmal salınım; dikeyde döngü
  p.y = mod(p.y + uTime * (0.04 + aSeed.x * 0.06) + uHeight * 0.5, uHeight) - uHeight * 0.5;
  p.x += sin(uTime * (0.2 + aSeed.y * 0.3) + aSeed.z * 6.28) * 0.18;
  p.z += cos(uTime * (0.15 + aSeed.x * 0.2) + aSeed.y * 6.28) * 0.12;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float depth = -mv.z;
  float coc = clamp(abs(depth - uFocus) / 2.5, 0.0, 1.0);
  vBlur = coc;

  float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed.w * 1.5) + aSeed.z * 20.0);
  // Dikey uçlarda yumuşak solma (döngü atlaması görünmesin)
  float edgeFade = smoothstep(0.5, 0.38, abs(p.y / uHeight));
  vAlpha = twinkle * edgeFade * mix(1.0, 0.25, coc);
  vTint = aSeed.w;

  gl_PointSize = uSize * (0.5 + aSeed.w) * (1.0 + coc * 3.5) * uPixelRatio / max(depth, 0.1);
  gl_Position = projectionMatrix * mv;
}
`;

export const particlesFragment = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying float vAlpha;
varying float vBlur;
varying float vTint;

void main() {
  float d = length(gl_PointCoord - 0.5);
  // Keskin çekirdek ↔ yumuşak disk: bulanıklığa göre
  float core = exp(-d * d * mix(60.0, 14.0, vBlur));
  float disk = smoothstep(0.5, mix(0.1, 0.42, vBlur), d);
  float a = mix(core, disk * 0.6, vBlur) * vAlpha * uOpacity;
  if (a < 0.003) discard;
  vec3 c = mix(uColorA, uColorB, step(0.72, vTint));
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}
`;
