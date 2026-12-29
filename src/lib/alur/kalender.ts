import { HARI_LIBUR_SEMENTARA } from "@/lib/hari-kerja";

/**
 * Hari libur dan batas waktu untuk semua hitungan hari kerja (keputusan desain
 * nomor 7). Di aplikasi nilainya dibaca dari tabel `hari_libur` dan
 * `batas_waktu` (src/lib/data/basis-data.ts) lalu diteruskan sebagai parameter.
 * `KALENDER_BAWAAN` hanya nilai bawaan agar fungsi murni dan test tetap bisa
 * dipakai tanpa database.
 */

/** Sama dengan enum KodeBatas di prisma/schema.prisma. */
export const KODE_BATAS = ["pemasukan", "admin", "ppk", "ppspm", "bendahara", "pelaksana"] as const;
export type KodeBatas = (typeof KODE_BATAS)[number];

export type Kalender = {
  /** Tanggal libur "yyyy-MM-dd". */
  hariLibur: readonly string[];
  /** Batas dalam hari kerja: pemasukan SPJ dan lima tahap. */
  batas: Readonly<Record<KodeBatas, number>>;
};

/**
 * Batas bawaan (keputusan Kasubbag Umum 24 Des 2026): pemasukan SPJ 5 hari
 * kerja setelah surat tugas berakhir, Tim Administrasi 2, PPK 5, PPSPM 2,
 * Bendahara 5, pelaksana (perbaikan) 3.
 */
export const BATAS_WAKTU_BAWAAN: Readonly<Record<KodeBatas, number>> = {
  pemasukan: 5,
  admin: 2,
  ppk: 5,
  ppspm: 2,
  bendahara: 5,
  pelaksana: 3,
};

export const KALENDER_BAWAAN: Kalender = {
  hariLibur: HARI_LIBUR_SEMENTARA,
  batas: BATAS_WAKTU_BAWAAN,
};
