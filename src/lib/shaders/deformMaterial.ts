import * as THREE from "three";

/**
 * Prosedürel yüzeyler (taç yaprak, çanak yaprak, yaprak) için ortak materyal.
 *
 * Geometri yalnızca (u, v) parametre ızgarasıdır: position.xy = (u ∈ [-0.5, 0.5], v ∈ [0, 1]).
 * Gerçek şekil vertex shader'da `vec3 deform(vec2 uv)` ile hesaplanır; normaller
 * aynı fonksiyonun sonlu farklarıyla bulunur. Bu sayede açılma/kıvrılma tamamen
 * GPU'da, tek uniform değişimiyle animasyonlanır ve ışıklandırma her zaman doğrudur.
 *
 * MeshPhysicalMaterial'in ışık modeli (sheen, clearcoat, IBL'siz fiziksel ışık)
 * korunur; yalnızca konum, normal ve yüzey rengi enjekte edilir.
 */
export interface DeformMaterialOptions {
  /** Program önbelleği için benzersiz anahtar. */
  key: string;
  uniforms: Record<string, THREE.IUniform>;
  /** Vertex tarafı: uniform/attribute bildirimleri + yardımcılar + `vec3 deform(vec2 uv)`
   *  Fonksiyon isteğe bağlı olarak `vData` (vec4) varying'ini doldurabilir. */
  vertex: string;
  /** Fragment tarafı: `vec3 surfaceColor(vec2 uv, vec4 data, bool front)` ve isteğe bağlı
   *  `bool surfaceDiscard(vec2 uv, vec4 data)`; `float surfaceGlow(...)` ışık geçirgenliği. */
  fragment: string;
  params?: THREE.MeshPhysicalMaterialParameters;
  /** Sonlu fark adımı (uv uzayında). */
  epsilon?: number;
}

const SHARED_VARYINGS = /* glsl */ `
varying vec2 vSurfUv;
varying vec4 vData;
`;

export function createDeformMaterial(opts: DeformMaterialOptions): THREE.MeshPhysicalMaterial {
  const material = new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    ...opts.params,
  });
  const eps = (opts.epsilon ?? 0.004).toFixed(5);

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, opts.uniforms);

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SHARED_VARYINGS}\n${opts.vertex}`)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        vec2 surfUv = position.xy;
        vec3 surfP = deform(surfUv);
        vec4 surfData = vData;
        vec3 surfPu = deform(surfUv + vec2(${eps}, 0.0));
        vec3 surfPv = deform(surfUv + vec2(0.0, ${eps}));
        vData = surfData;
        vec3 surfN = cross(surfPu - surfP, surfPv - surfP);
        float surfLen = length(surfN);
        vec3 objectNormal = surfLen > 1e-10 ? surfN / surfLen : vec3(0.0, 0.0, 1.0);
        vSurfUv = surfUv;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif
        `,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = surfP;");

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SHARED_VARYINGS}\n${opts.fragment}`)
      .replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        /* glsl */ `
        if (surfaceDiscard(vSurfUv, vData)) discard;
        vec4 diffuseColor = vec4( surfaceColor(vSurfUv, vData, gl_FrontFacing), opacity );
        `,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        // Işık geçirgenliği (subsurface taklidi): kenarlarda ve arkadan gelen ışıkta hafif parıltı.
        {
          vec3 V = normalize(vViewPosition);
          float facing = abs(dot(normalize(normal), V));
          float rim = pow(1.0 - facing, 2.0);
          outgoingLight += diffuseColor.rgb * surfaceGlow(vSurfUv, vData) * (0.35 + rim);
        }
        #include <opaque_fragment>
        `,
      );
  };

  material.customProgramCacheKey = () => opts.key;
  return material;
}

/** (u, v) parametre ızgarası: x = u ∈ [-0.5, 0.5], y = v ∈ [0, 1]. */
export function createSurfaceGrid(segU: number, segV: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
  geo.translate(0, 0.5, 0);
  return geo;
}

/** Spine (omurga) yayı: sabit eğrilikli dairesel yay için kapalı form. GLSL'de ortak kullanılır. */
export const ARC_GLSL = /* glsl */ `
vec2 arcPos(float a0, float k, float t) {
  if (abs(k) < 1e-3) return t * vec2(sin(a0), cos(a0));
  return vec2((cos(a0) - cos(a0 + k * t)) / k, (sin(a0 + k * t) - sin(a0)) / k);
}
// İki eğrilik bölgeli omurga: [0, t1] k1, [t1, ...] k2. (out, up) düzleminde konum + açı döndürür.
vec3 spine(float a0, float k1, float k2, float t1, float t) {
  if (t <= t1) return vec3(arcPos(a0, k1, t), a0 + k1 * t);
  vec2 p1 = arcPos(a0, k1, t1);
  float a1 = a0 + k1 * t1;
  return vec3(p1 + arcPos(a1, k2, t - t1), a1 + k2 * (t - t1));
}
`;

/** Vertex ve fragment shader'larda ortak, ucuz hash. */
export const HASH_GLSL = /* glsl */ `
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
`;
