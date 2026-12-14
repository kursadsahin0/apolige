import * as THREE from "three";
import { createRandom } from "@/lib/math";
import { createSurfaceGrid } from "@/lib/shaders/deformMaterial";
import {
  createPetalMaterial,
  createReceptacleMaterial,
  createSepalMaterial,
  type SharedUniforms,
} from "./materials";

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export interface RoseHeadOptions {
  petalCount: number;
  sepalCount: number;
  /** Yaprak ızgara çözünürlüğü (mobilde düşürülür). */
  detail: number;
}

/** Instanced yüzey: tüm yapraklar tek draw call; şekil GPU'da hesaplanır. */
function createInstancedSurface(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  data: Float32Array,
  count: number,
  attr: string,
): THREE.InstancedMesh {
  geometry.setAttribute(attr, new THREE.InstancedBufferAttribute(data, 4));
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  // Geometri yalnızca uv ızgarası; gerçek sınırlar shader'da — culling'i kapat.
  mesh.frustumCulled = false;
  return mesh;
}

export function createRoseHead(u: SharedUniforms, opts: RoseHeadOptions) {
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];

  // Çiçek tablası (receptacle): taç yaprakların çıktığı yeşil şişkinlik
  const profile = [
    [0.016, -0.17],
    [0.03, -0.13],
    [0.062, -0.075],
    [0.088, -0.03],
    [0.1, 0.0],
    [0.085, 0.03],
    [0.0, 0.045],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const recGeo = new THREE.LatheGeometry(profile, 24);
  const recMat = createReceptacleMaterial();
  group.add(new THREE.Mesh(recGeo, recMat));

  // Taç yapraklar: altın açı spirali (filotaksi), içten dışa katman
  const rand = createRandom(1402);
  const pData = new Float32Array(opts.petalCount * 4);
  for (let i = 0; i < opts.petalCount; i++) {
    pData[i * 4] = i * GOLDEN_ANGLE;
    pData[i * 4 + 1] = i / (opts.petalCount - 1);
    pData[i * 4 + 2] = rand();
  }
  const petalGeo = createSurfaceGrid(Math.round(opts.detail * 0.75), opts.detail);
  const petalMat = createPetalMaterial(u);
  const petals = createInstancedSurface(petalGeo, petalMat, pData, opts.petalCount, "aPetal");
  group.add(petals);

  // Çanak yapraklar
  const sData = new Float32Array(opts.sepalCount * 4);
  for (let i = 0; i < opts.sepalCount; i++) {
    sData[i * 4] = (i / opts.sepalCount) * Math.PI * 2 + 0.3;
    sData[i * 4 + 2] = rand();
  }
  const sepalGeo = createSurfaceGrid(6, Math.round(opts.detail * 0.6));
  const sepalMat = createSepalMaterial(u);
  group.add(createInstancedSurface(sepalGeo, sepalMat, sData, opts.sepalCount, "aPetal"));

  disposables.push(recGeo, recMat, petalGeo, petalMat, sepalGeo, sepalMat);

  return {
    group,
    petals,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
