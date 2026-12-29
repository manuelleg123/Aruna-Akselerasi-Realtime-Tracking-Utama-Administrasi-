/**
 * Username = bagian email BPS sebelum "@", misalnya `emanuel.lega`. Beberapa
 * memakai tanda hubung (`-pppk`), yang ditolak validator bawaan plugin
 * username Better Auth (`/^[a-zA-Z0-9_.]+$/`), jadi tanda hubung diizinkan.
 * Dipakai `auth.ts` dan seed.
 */
export const POLA_USERNAME = /^[a-zA-Z0-9_.-]+$/;

/** Batas panjang bawaan plugin username Better Auth. */
export const PANJANG_USERNAME = { min: 3, maks: 30 } as const;

export function usernameSah(username: string): boolean {
  return (
    username.length >= PANJANG_USERNAME.min &&
    username.length <= PANJANG_USERNAME.maks &&
    POLA_USERNAME.test(username)
  );
}
