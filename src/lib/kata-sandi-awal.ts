import { randomInt } from "node:crypto";

/** Tanpa huruf dan angka yang mudah tertukar (0/O, 1/l/I). */
const HURUF = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Kata sandi awal acak untuk akun baru atau reset kata sandi: 12 karakter
 * dalam tiga kelompok (mis. `k7Rm-Qx2p-9WbT`), sekitar 70 bit acak dari
 * generator kriptografis. Dibuat di server; hanya hash-nya yang disimpan.
 */
export function buatKataSandiAwal(): string {
  const kelompok = Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => HURUF[randomInt(HURUF.length)]).join(""),
  );
  return kelompok.join("-");
}
