import * as THREE from "three";
import { palette } from "@/config/palette";
import { createDeformMaterial } from "@/lib/shaders/deformMaterial";
import { petalFragment, petalVertex } from "@/lib/shaders/petal";
import { sepalFragment, sepalVertex } from "@/lib/shaders/sepal";
import { leafFragment, leafVertex } from "@/lib/shaders/leaf";

const col = (hex: string) => new THREE.Color(hex);

/** Tüm bitki shader'larının paylaştığı uniform'lar (tek yerden güncellenir). */
export interface SharedUniforms {
  uTime: THREE.IUniform<number>;
  uWind: THREE.IUniform<THREE.Vector2>;
  uBloom: THREE.IUniform<number>;
  uHover: THREE.IUniform<number>;
}

export const createSharedUniforms = (): SharedUniforms => ({
  uTime: { value: 0 },
  uWind: { value: new THREE.Vector2() },
  uBloom: { value: 1 },
  uHover: { value: 0 },
});

export function createPetalMaterial(u: SharedUniforms) {
  return createDeformMaterial({
    key: "rose-petal",
    vertex: petalVertex,
    fragment: petalFragment,
    uniforms: {
      ...u,
      uPetal: { value: col(palette.petal) },
      uPetalLight: { value: col(palette.petalLight) },
      uPetalDeep: { value: col("#D25A7A") },
      uBaseColor: { value: col("#F2E3B0") },
    },
    params: {
      roughness: 0.62,
      sheen: 0.55,
      sheenRoughness: 0.4,
      sheenColor: col("#F7B9C8"),
      specularIntensity: 0.35,
    },
  });
}

export function createSepalMaterial(u: SharedUniforms) {
  return createDeformMaterial({
    key: "rose-sepal",
    vertex: sepalVertex,
    fragment: sepalFragment,
    uniforms: {
      uTime: u.uTime,
      uBloom: u.uBloom,
      uLeaf: { value: col(palette.leaf) },
      uLeafDark: { value: col("#22402A") },
    },
    params: { roughness: 0.55, sheen: 0.4, sheenColor: col("#9DB58A"), sheenRoughness: 0.6 },
  });
}

export function createLeafMaterial(u: SharedUniforms, unfold: THREE.IUniform<number>) {
  return createDeformMaterial({
    key: "rose-leaf",
    vertex: leafVertex,
    fragment: leafFragment,
    uniforms: {
      uTime: u.uTime,
      uWind: u.uWind,
      uUnfold: unfold,
      uLeaf: { value: col(palette.leaf) },
      uLeafDark: { value: col("#1C3A24") },
      uLeafYoung: { value: col("#4E3322") },
    },
    params: { roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35, specularIntensity: 0.5 },
  });
}

export const createStemMaterial = () =>
  new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, clearcoat: 0.2, clearcoatRoughness: 0.5 });

export const createReceptacleMaterial = () =>
  new THREE.MeshPhysicalMaterial({ color: col("#3E6B3F"), roughness: 0.5, clearcoat: 0.2 });

export const createThornMaterial = () =>
  new THREE.MeshPhysicalMaterial({ color: col("#6E3B2E"), roughness: 0.4, clearcoat: 0.4 });
