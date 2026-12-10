// Contoh peran sementara untuk membuktikan pembatasan halaman.
// Daftar peran dan hak akses final ARUNA menyusul.
export const PERAN = ["admin", "user"] as const;

export type Peran = (typeof PERAN)[number];

export const PERAN_BAWAAN: Peran = "user";
