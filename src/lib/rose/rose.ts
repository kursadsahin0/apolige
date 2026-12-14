import * as THREE from "three";
import type { PlantState } from "@/lib/plantState";
import { createRandom, easeOutCubic, progress } from "@/lib/math";
import { Stem } from "./stem";
import { createRoseHead } from "./head";
import { createLeafCluster } from "./leafCluster";
import { createSharedUniforms, createStemMaterial, createThornMaterial } from "./materials";

export interface RoseQuality {
  /** Yüzey ızgara çözünürlüğü. */
  detail: number;
  petalCount: number;
}

export const QUALITY_HIGH: RoseQuality = { detail: 30, petalCount: 34 };
export const QUALITY_LOW: RoseQuality = { detail: 18, petalCount: 28 };

/** Gövde boyunca yaprak kümeleri: t = gövde üzerindeki konum, açılma sırası buna göre. */
const LEAF_LAYOUT = [
  { t: 0.3, azimuth: 0.4, leaflets: 5, length: 0.42, tilt: 0.45, roll: 0.75 },
  { t: 0.52, azimuth: 0.4 + Math.PI * 0.9, leaflets: 5, length: 0.38, tilt: 0.5, roll: -0.7 },
  { t: 0.72, azimuth: 0.4 + Math.PI * 1.7, leaflets: 3, length: 0.28, tilt: 0.6, roll: 0.6 },
] as const;

const THORNS = [0.12, 0.2, 0.37, 0.45, 0.6, 0.66, 0.8];

/** Gövde kontrol noktaları (dinlenme hâli): hafif S kıvrımı. */
const STEM_POINTS: [number, number, number][] = [
  [0, -1.78, 0],
  [0.035, -1.1, 0.02],
  [-0.03, -0.55, -0.015],
  [-0.045, -0.05, 0.01],
  [0.0, 0.33, 0.05],
  [0.03, 0.56, 0.17],
];

/**
 * Gül bitkisinin tamamı. React'ten bağımsız, saf Three.js nesnesi:
 * `update(state, time)` her karede çağrılır ve tüm büyüme aşamalarını uygular.
 */
export function createRose(quality: RoseQuality) {
  const root = new THREE.Group();
  const uniforms = createSharedUniforms();

  // --- Gövde
  const rest = STEM_POINTS.map((p) => new THREE.Vector3(...p));
  const live = rest.map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(live, false, "centripetal");
  const stem = new Stem({
    rings: 72,
    radial: quality.detail > 20 ? 12 : 8,
    radius: (t) => THREE.MathUtils.lerp(0.026, 0.016, t),
    colorBase: new THREE.Color("#2C4A2E"),
    colorTop: new THREE.Color("#4F5A33"),
  });
  const stemMat = createStemMaterial();
  root.add(new THREE.Mesh(stem.geometry, stemMat));

  // --- Dikenler
  const thornGeo = new THREE.ConeGeometry(0.011, 0.05, 6, 1);
  thornGeo.translate(0, 0.025, 0);
  const thornMat = createThornMaterial();
  const thorns = new THREE.InstancedMesh(thornGeo, thornMat, THORNS.length);
  thorns.frustumCulled = false;
  root.add(thorns);
  const rand = createRandom(77);
  const thornAz = THORNS.map(() => rand() * Math.PI * 2);

  // --- Yapraklar
  const clusters = LEAF_LAYOUT.map((l, i) => {
    const c = createLeafCluster(uniforms, {
      leaflets: l.leaflets,
      length: l.length,
      seed: i + 0.37,
      detail: quality.detail,
    });
    root.add(c.group);
    return { ...c, layout: l };
  });

  // --- Çiçek başı
  const head = createRoseHead(uniforms, { petalCount: quality.petalCount, sepalCount: 5, detail: quality.detail });
  root.add(head.group);

  // Geçici nesneler
  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const wind = new THREE.Vector2();

  function update(state: PlantState, time: number) {
    // Doğal rüzgâr: farklı frekanslı sinüslerin toplamı (tekrar hissi vermez)
    const gust = 0.6 + 0.4 * Math.sin(time * 0.23);
    wind.set(
      (Math.sin(time * 0.71) * 0.6 + Math.sin(time * 1.63 + 1.3) * 0.25) * gust,
      (Math.sin(time * 0.53 + 2.1) * 0.45 + Math.sin(time * 1.37) * 0.18) * gust,
    );
    uniforms.uTime.value = time;
    uniforms.uWind.value.copy(wind);
    uniforms.uBloom.value = state.bloom;
    uniforms.uHover.value = state.hover;

    // Rüzgâr gövdeyi yüksekliğin karesiyle büker; tam açmış çiçek biraz daha ağırdır
    const sway = 0.035 + 0.02 * state.bloom;
    for (let i = 0; i < rest.length; i++) {
      const h = i / (rest.length - 1);
      live[i].copy(rest[i]);
      live[i].x += wind.x * sway * h * h;
      live[i].z += wind.y * sway * h * h;
    }

    const grow = Math.max(state.stem, 0.0001);
    stem.update(curve, grow);

    // Dikenler: gövde o noktaya ulaştığında belirir
    THORNS.forEach((t, i) => {
      const k = easeOutCubic(progress(grow, t, t + 0.12));
      curve.getPoint(t, p);
      curve.getTangent(t, tan);
      radial.set(Math.cos(thornAz[i]), 0, Math.sin(thornAz[i]));
      radial.addScaledVector(tan, -radial.dot(tan)).normalize();
      // Gül dikenleri hafifçe aşağı kancalıdır
      dir.copy(radial).multiplyScalar(0.9).addScaledVector(tan, -0.35).normalize();
      q.setFromUnitVectors(up, dir);
      const r = THREE.MathUtils.lerp(0.026, 0.016, t) * 0.8;
      p.addScaledVector(radial, r);
      s.setScalar(k * (0.8 + 0.4 * ((i * 0.37) % 1)));
      m.compose(p, q, s);
      thorns.setMatrixAt(i, m);
    });
    thorns.instanceMatrix.needsUpdate = true;

    // Yaprak kümeleri: gövde ulaştıktan sonra sırayla açılır
    clusters.forEach((c, i) => {
      const { t, azimuth, tilt, roll } = c.layout;
      const reached = progress(grow, t, t + 0.08);
      const start = i * 0.22;
      const unfold = progress(state.leaves, start, start + 0.62) * reached;
      c.unfold.value = unfold;
      curve.getPoint(t, p);
      c.group.position.copy(p);
      c.group.rotation.set(roll, azimuth, tilt + wind.x * 0.04, "YZX");
      c.group.scale.setScalar(Math.max(0.0001, easeOutCubic(progress(unfold, 0, 0.55))));
    });

    // Çiçek başı: gövde ucunda, teğet yönünde; tomurcuk aşamasında büyür
    curve.getPoint(1, p);
    curve.getTangent(1, tan);
    q.setFromUnitVectors(up, tan);
    head.group.position.copy(p);
    head.group.quaternion.copy(q);
    // Görünmez hâlde bile çizilmeye devam eder (ölçek ~0): shader'lar ilk karede derlenir,
    // böylece tomurcuk belirdiğinde animasyonda takılma olmaz.
    head.group.scale.setScalar(Math.max(0.0001, easeOutCubic(state.bud)));
  }

  function dispose() {
    stem.dispose();
    stemMat.dispose();
    thornGeo.dispose();
    thornMat.dispose();
    clusters.forEach((c) => c.dispose());
    head.dispose();
  }

  return { root, update, dispose, uniforms };
}

export type Rose = ReturnType<typeof createRose>;
