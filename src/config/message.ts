/**
 * Romantik mesaj — metni değiştirmek için yalnızca burayı düzenle.
 * Her satır, çiçek tamamen açıldıktan sonra sırayla belirir.
 */
export interface MessageLine {
  text: string;
  /** Bir önceki satırdan sonra kaç saniye beklensin. */
  delay: number;
}

export const message: MessageLine[] = [
  { text: "Bu çiçek sana...", delay: 0 },
  { text: "Dünyadaki en güzel şeyleri hatırlatsın. ❤️", delay: 1.8 },
];
