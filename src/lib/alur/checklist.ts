import type {
  Kelengkapan,
  KodeKelengkapan,
  KodePemeriksaan,
  NilaiKelengkapan,
  NilaiPemeriksaan,
  Pemeriksaan,
} from "./tipe";

/** Butir kelengkapan berkas, dicek Tim Administrasi setelah serah terima. Butir contoh, disesuaikan dengan SOP. */
export const BUTIR_KELENGKAPAN: readonly { kode: KodeKelengkapan; label: string }[] = [
  { kode: "st", label: "Surat tugas" },
  { kode: "spd", label: "SPD dengan visum tempat tujuan" },
  { kode: "laporan", label: "Laporan perjalanan dinas" },
  { kode: "dokumentasi", label: "Dokumentasi kegiatan (foto)" },
  { kode: "transportasi", label: "Bukti transportasi (tiket, kuitansi sewa)" },
  { kode: "penginapan", label: "Bukti penginapan atau keterangan tidak menginap" },
  { kode: "riil", label: "Daftar pengeluaran riil" },
  { kode: "kuitansi", label: "Kuitansi dan rincian biaya" },
];

/** Butir pemeriksaan dokumen oleh PPK. */
export const BUTIR_PEMERIKSAAN: readonly { kode: KodePemeriksaan; label: string }[] = [
  { kode: "ttd", label: "Surat tugas dan SPD ditandatangani pejabat berwenang" },
  { kode: "visum", label: "Visum dan cap sesuai lokasi dan tanggal tujuan" },
  { kode: "laporan", label: "Laporan memuat hasil kegiatan sesuai surat tugas" },
  { kode: "dokumentasi", label: "Dokumentasi sesuai lokasi dan waktu kegiatan" },
  { kode: "transportasi", label: "Bukti transportasi sah dan nominalnya sesuai" },
  { kode: "penginapan", label: "Bukti penginapan atau keterangan sesuai ketentuan" },
  { kode: "riil", label: "Pengeluaran riil wajar dan ditandatangani" },
  { kode: "kuitansi", label: "Rincian biaya sesuai standar biaya dan perhitungannya benar" },
  { kode: "konsistensi", label: "Nama, tanggal, dan nominal konsisten antardokumen" },
];

export const LABEL_KELENGKAPAN: Record<NilaiKelengkapan, string> = {
  ada: "Ada",
  tidak: "Tidak ada",
  na: "Tidak berlaku",
};

export const LABEL_PEMERIKSAAN: Record<NilaiPemeriksaan, string> = {
  sesuai: "Sesuai",
  perbaikan: "Perlu perbaikan",
  na: "N/A",
};

/** Catatan untuk butir kelengkapan yang tidak ada. */
export const CATATAN_BELUM_DILAMPIRKAN = "Belum dilampirkan";

const labelButir = new Map<string, string>([
  ...BUTIR_KELENGKAPAN.map((b) => [`k:${b.kode}`, b.label] as const),
  ...BUTIR_PEMERIKSAAN.map((b) => [`p:${b.kode}`, b.label] as const),
]);

export function labelButirKelengkapan(kode: string): string {
  return labelButir.get(`k:${kode}`) ?? kode;
}

export function labelButirPemeriksaan(kode: string): string {
  return labelButir.get(`p:${kode}`) ?? kode;
}

export function kelengkapanKosong(): Kelengkapan {
  return Object.fromEntries(BUTIR_KELENGKAPAN.map((b) => [b.kode, null])) as Kelengkapan;
}

export function pemeriksaanKosong(): Pemeriksaan {
  return Object.fromEntries(BUTIR_PEMERIKSAAN.map((b) => [b.kode, { nilai: null }])) as Pemeriksaan;
}

/** Semua butir ada atau tidak berlaku: berkas boleh diteruskan ke PPK. */
export function kelengkapanLengkap(k: Kelengkapan): boolean {
  return BUTIR_KELENGKAPAN.every((b) => k[b.kode] === "ada" || k[b.kode] === "na");
}

/** Ada butir yang tidak ada: berkas boleh dikembalikan ke pelaksana. */
export function kelengkapanKurang(k: Kelengkapan): boolean {
  return BUTIR_KELENGKAPAN.some((b) => k[b.kode] === "tidak");
}

/** Butir yang tidak ada, untuk riwayat pengembalian. */
export function butirBelumDilampirkan(k: Kelengkapan) {
  return BUTIR_KELENGKAPAN.filter((b) => k[b.kode] === "tidak").map((b) => ({
    kode: b.kode,
    catatan: CATATAN_BELUM_DILAMPIRKAN,
  }));
}

/** Semua butir sesuai atau N/A: berkas boleh diteruskan ke PPSPM. */
export function pemeriksaanSesuai(p: Pemeriksaan): boolean {
  return BUTIR_PEMERIKSAAN.every((b) => p[b.kode].nilai === "sesuai" || p[b.kode].nilai === "na");
}

/** Ada butir perlu perbaikan: berkas boleh dikembalikan (seperti prototype). */
export function pemeriksaanPerluPerbaikan(p: Pemeriksaan): boolean {
  return BUTIR_PEMERIKSAAN.some((b) => p[b.kode].nilai === "perbaikan");
}

/** Butir yang perlu perbaikan beserta catatannya, untuk riwayat pengembalian. */
export function butirPerbaikan(p: Pemeriksaan) {
  return BUTIR_PEMERIKSAAN.filter((b) => p[b.kode].nilai === "perbaikan").map((b) => ({
    kode: b.kode,
    catatan: p[b.kode].catatan?.trim() || "Perlu diperbaiki",
  }));
}

/**
 * Setelah serah ulang diterima: butir yang tadinya perlu perbaikan dikosongkan
 * dan catatannya disimpan sebagai "catatan sebelumnya".
 */
export function siapkanPemeriksaanUlang(p: Pemeriksaan): Pemeriksaan {
  return Object.fromEntries(
    BUTIR_PEMERIKSAAN.map(({ kode }) => {
      const butir = p[kode];
      return [
        kode,
        butir.nilai === "perbaikan"
          ? { nilai: null, catatanSebelumnya: butir.catatan || "Perlu diperbaiki" }
          : butir,
      ];
    }),
  ) as Pemeriksaan;
}

/** Setelah serah ulang diterima: butir kelengkapan "Tidak ada" dikosongkan agar dicek lagi. */
export function siapkanKelengkapanUlang(k: Kelengkapan): Kelengkapan {
  return Object.fromEntries(
    BUTIR_KELENGKAPAN.map(({ kode }) => [kode, k[kode] === "tidak" ? null : k[kode]]),
  ) as Kelengkapan;
}
