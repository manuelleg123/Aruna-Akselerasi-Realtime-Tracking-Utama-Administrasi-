// Contoh peran sementara untuk membuktikan pembatasan halaman.
// Daftar peran dan hak akses final ARUNA menyusul.
export const PERAN = ["admin", "user"] as const;

export type Peran = (typeof PERAN)[number];

export const PERAN_BAWAAN: Peran = "user";

/** Nama peran untuk ditampilkan ke pengguna. */
export const LABEL_PERAN: Record<Peran, string> = {
  admin: "Admin",
  user: "Pengguna",
};

export function labelPeran(peran: string | null | undefined): string {
  return LABEL_PERAN[peran as Peran] ?? "Tanpa peran";
}
