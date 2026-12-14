import * as THREE from "three";

/**
 * Gövde geometrisi. Halkalar eğri boyunca paralel taşıma çerçeveleriyle yerleştirilir;
 * büyüme (grow) eğrinin yalnızca [0, grow] kısmını örnekler, uçta yuvarlak bir kapak oluşur.
 * Her karede ~1k vertex güncellenir — CPU için önemsiz, rüzgâr bükülmesine imkân verir.
 */
export interface StemOptions {
  rings: number;
  radial: number;
  radius: (t: number) => number;
  colorBase: THREE.Color;
  colorTop: THREE.Color;
}

export class Stem {
  readonly geometry = new THREE.BufferGeometry();
  private readonly opts: StemOptions;
  private readonly pos: Float32Array;
  private readonly nrm: Float32Array;
  private readonly col: Float32Array;

  // Yeniden kullanılan geçici vektörler (GC baskısını önler)
  private readonly p = new THREE.Vector3();
  private readonly T = new THREE.Vector3();
  private readonly N = new THREE.Vector3();
  private readonly B = new THREE.Vector3();
  private readonly d = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor(opts: StemOptions) {
    this.opts = opts;
    const { rings, radial } = opts;
    const vcount = rings * (radial + 1);
    this.pos = new Float32Array(vcount * 3);
    this.nrm = new Float32Array(vcount * 3);
    this.col = new Float32Array(vcount * 3);

    const index: number[] = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.geometry.setIndex(index);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("normal", new THREE.BufferAttribute(this.nrm, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
  }

  update(curve: THREE.Curve<THREE.Vector3>, grow: number): void {
    const { rings, radial, radius, colorBase, colorTop } = this.opts;
    const { p, T, N, B, d, c } = this;
    const g = Math.max(grow, 1e-4);
    const cap = Math.min(0.035, g);

    // İlk çerçeve
    curve.getTangent(0, T);
    N.set(1, 0, 0).addScaledVector(T, -T.x).normalize();

    for (let i = 0; i < rings; i++) {
      const t = (i / (rings - 1)) * g;
      curve.getPoint(t, p);
      curve.getTangent(t, T);
      // Paralel taşıma: N'yi yeni teğete dik tut
      N.addScaledVector(T, -N.dot(T)).normalize();
      B.crossVectors(T, N);

      let r = radius(t);
      const k = (t - (g - cap)) / cap;
      if (k > 0) r *= Math.sqrt(Math.max(0, 1 - k * k));

      c.copy(colorBase).lerp(colorTop, THREE.MathUtils.smoothstep(t, 0.55, 1.0));

      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        d.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        const o = (i * (radial + 1) + j) * 3;
        this.pos[o] = p.x + d.x * r;
        this.pos[o + 1] = p.y + d.y * r;
        this.pos[o + 2] = p.z + d.z * r;
        this.nrm[o] = d.x;
        this.nrm[o + 1] = d.y;
        this.nrm[o + 2] = d.z;
        // Uzunlamasına ince çizgiler: hafif ton farkı
        const stripe = 0.93 + 0.07 * Math.cos(a * 5 + t * 3);
        this.col[o] = c.r * stripe;
        this.col[o + 1] = c.g * stripe;
        this.col[o + 2] = c.b * stripe;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.computeBoundingSphere();
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
