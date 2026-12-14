/**
 * Bitkinin büyüme durumu. React state değil, düz bir mutable nesne:
 * GSAP doğrudan bu değerleri tween'ler, sahne her karede okur —
 * böylece animasyon sırasında hiçbir React yeniden render'ı olmaz.
 * Tüm değerler 0 → 1 aralığındadır.
 */
export interface PlantState {
  /** Sahnenin sinematik açılışı (arka plan, ışık). */
  reveal: number;
  /** Ortam ışık parçacıklarının görünürlüğü. */
  ambient: number;
  /** Sinematik kamera yolculuğu: topraktan çiçeğe. */
  camera: number;
  /** Gövdenin büyüme oranı. */
  stem: number;
  /** Yaprakların oluşması ve açılması. */
  leaves: number;
  /** Tomurcuğun oluşması (boyut + çanak yapraklar). */
  bud: number;
  /** Taç yaprakların açılması. */
  bloom: number;
  /** Çiçek çevresindeki ışık parçacıkları. */
  aura: number;
  /** Fare / dokunma ile çiçeğe yakınlık (hover ışığı). */
  hover: number;
}

export const createPlantState = (complete = false): PlantState => {
  const v = complete ? 1 : 0;
  return { reveal: v, ambient: v, camera: v, stem: v, leaves: v, bud: v, bloom: v, aura: v, hover: 0 };
};
