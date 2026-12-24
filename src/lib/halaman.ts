/** Pilihan jumlah berkas per halaman di Daftar Pengajuan Berkas. */
export const PILIHAN_PER_HALAMAN = [10, 20, 30, 40, 50] as const;

/**
 * Nomor halaman untuk tombol penomoran, mulai dari 1. Bila halamannya banyak,
 * nomor di tengah disingkat dengan "…", mis. `1 … 4 5 6 … 12`. Halaman
 * pertama, terakhir, dan tetangga halaman aktif selalu tampil.
 */
export function nomorHalaman(aktif: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const awal = Math.max(2, Math.min(aktif - 1, total - 4));
  const akhir = Math.min(total - 1, Math.max(aktif + 1, 5));
  return [
    1,
    ...(awal > 2 ? (["…"] as const) : []),
    ...Array.from({ length: akhir - awal + 1 }, (_, i) => awal + i),
    ...(akhir < total - 1 ? (["…"] as const) : []),
    total,
  ];
}

/** "Menampilkan 1 sampai 10 dari 21 berkas", atau teks kosong bila tidak ada hasil. */
export function teksRentang(halaman: number, perHalaman: number, jumlah: number): string {
  if (jumlah === 0) return "Tidak ada berkas yang cocok.";
  const dari = (halaman - 1) * perHalaman + 1;
  const sampai = Math.min(halaman * perHalaman, jumlah);
  return `Menampilkan ${dari} sampai ${sampai} dari ${jumlah} berkas`;
}
