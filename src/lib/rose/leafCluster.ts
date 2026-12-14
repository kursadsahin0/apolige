import * as THREE from "three";
import { createSurfaceGrid } from "@/lib/shaders/deformMaterial";
import { createLeafMaterial, type SharedUniforms } from "./materials";

/**
 * Bileşik gül yaprağı: ince yaprak sapı (petiole) + 3 veya 5 yaprakçık.
 * Yerel eksen: +X sap yönü (gövdeden dışarı), +Y yukarı.
 */
export interface LeafClusterOptions {
  leaflets: 3 | 5;
  length: number;
  seed: number;
  detail: number;
}

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();

export function createLeafCluster(u: SharedUniforms, opts: LeafClusterOptions) {
  const group = new THREE.Group();
  const unfold: THREE.IUniform<number> = { value: 1 };
  const L = opts.length;

  // Yaprak sapı: yukarı kavis yapıp hafifçe sarkan ince eğri
  const petiole = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(L * 0.5, L * 0.22, 0),
    new THREE.Vector3(L, L * 0.08, 0),
  );
  const petGeo = new THREE.TubeGeometry(petiole, 20, 0.0065, 6, false);
  const petMat = new THREE.MeshPhysicalMaterial({ color: "#3B6340", roughness: 0.5 });
  group.add(new THREE.Mesh(petGeo, petMat));

  // Yaprakçıklar: uçtaki tek + yanlarda çiftler
  type Slot = { t: number; yaw: number; size: number; delay: number };
  const slots: Slot[] = [{ t: 1, yaw: 0, size: 1, delay: 0 }];
  const pairs = opts.leaflets === 5 ? [0.42, 0.75] : [0.62];
  pairs.forEach((t, i) => {
    const size = 0.72 + t * 0.2;
    const delay = 0.12 + (pairs.length - 1 - i) * 0.14;
    slots.push({ t, yaw: 1.05, size, delay }, { t, yaw: -1.05, size, delay: delay + 0.04 });
  });

  const data = new Float32Array(slots.length * 4);
  const leafGeo = createSurfaceGrid(Math.max(6, Math.round(opts.detail * 0.4)), opts.detail);
  leafGeo.setAttribute("aLeaf", new THREE.InstancedBufferAttribute(data, 4));
  const leafMat = createLeafMaterial(u, unfold);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, slots.length);
  leaves.frustumCulled = false;

  const p = new THREE.Vector3();
  const tan = new THREE.Vector3();
  slots.forEach((s, i) => {
    petiole.getPoint(s.t, p);
    petiole.getTangent(s.t, tan);
    const baseYaw = Math.atan2(-tan.z, tan.x);
    const pitch = Math.atan2(tan.y, Math.hypot(tan.x, tan.z));
    // Yaprak shader'ında omurga zaten +X boyunca uzanır; burada yalnızca yön verilir.
    tmpE.set(0, baseYaw + s.yaw, pitch * 0.5, "YXZ");
    tmpQ.setFromEuler(tmpE);
    const sz = L * 0.78 * s.size;
    tmpS.set(sz, sz, sz);
    tmpM.compose(p, tmpQ, tmpS);
    leaves.setMatrixAt(i, tmpM);
    data[i * 4] = (opts.seed * 7.31 + i * 0.37) % 1;
    data[i * 4 + 1] = s.delay;
  });
  leaves.instanceMatrix.needsUpdate = true;
  group.add(leaves);

  return {
    group,
    unfold,
    dispose: () => {
      petGeo.dispose();
      petMat.dispose();
      leafGeo.dispose();
      leafMat.dispose();
    },
  };
}
