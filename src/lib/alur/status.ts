import type { Berkas, EntriRiwayat, KodeStatus, Tahap } from "./tipe";

export const LABEL_STATUS: Record<KodeStatus, string> = {
  diterima: "Diterima",
  diperiksa: "Diperiksa",
  dikembalikan: "Dikembalikan",
  ulang: "Diserahkan ulang",
  diteruskan_ppk: "Diteruskan ke PPK",
  diperiksa_ppk: "Diperiksa PPK",
  diteruskan_ppspm: "Diteruskan ke PPSPM",
  penerbitan_spm: "Penerbitan SPM",
  diteruskan_bendahara: "Diteruskan ke Bendahara",
  proses_pembayaran: "Proses Pembayaran",
  selesai: "Selesai",
};

/**
 * Tahap proses tempat berkas berada. "pelaksana" = berkas dikembalikan untuk
 * diperbaiki. Dipakai untuk posisi, warna, batas waktu, dan lama per tahap.
 */
export type TahapProses = "admin" | "ppk" | "ppspm" | "bendahara" | "pelaksana" | "selesai";

export const TAHAP_STATUS: Record<KodeStatus, TahapProses> = {
  diterima: "admin",
  diperiksa: "admin",
  ulang: "admin",
  dikembalikan: "pelaksana",
  diteruskan_ppk: "ppk",
  diperiksa_ppk: "ppk",
  diteruskan_ppspm: "ppspm",
  penerbitan_spm: "ppspm",
  diteruskan_bendahara: "bendahara",
  proses_pembayaran: "bendahara",
  selesai: "selesai",
};

/** Status "Diteruskan ke ...": berkas sudah dikirim, belum diterima pejabat berikutnya. */
export const STATUS_BELUM_DITERIMA: readonly KodeStatus[] = [
  "diteruskan_ppk",
  "diteruskan_ppspm",
  "diteruskan_bendahara",
];

/** Status yang dianggap sudah lolos pemeriksaan PPK. */
export const STATUS_LOLOS_PPK: readonly KodeStatus[] = [
  "diteruskan_ppspm",
  "penerbitan_spm",
  "diteruskan_bendahara",
  "proses_pembayaran",
  "selesai",
];

/** Indikator 5 langkah di detail berkas. */
export const LANGKAH = [
  "Kelengkapan",
  "Pemeriksaan PPK",
  "Penerbitan SPM",
  "Pembayaran",
  "Selesai",
] as const;

const INDEKS_LANGKAH: Record<Exclude<TahapProses, "pelaksana">, number> = {
  admin: 0,
  ppk: 1,
  ppspm: 2,
  bendahara: 3,
  selesai: 4,
};

/** Langkah tempat berkas dikembalikan, menurut asal pengembaliannya. */
const LANGKAH_KEMBALI: Record<Tahap, number> = { penerimaan: 0, ppk: 1, ppspm: 2 };

/** Entri riwayat yang mengubah status (tanpa catatan pengendalian). */
export function riwayatStatus(berkas: Berkas): EntriRiwayat[] {
  return berkas.riwayat.filter((e) => e.jenis !== "catatan");
}

export function entriTerakhir(berkas: Berkas): EntriRiwayat {
  const daftar = riwayatStatus(berkas);
  return daftar[daftar.length - 1];
}

/** Indeks langkah (0–4) berkas sekarang. Berkas dikembalikan berhenti di langkah asal pengembaliannya. */
export function indeksLangkah(berkas: Berkas): number {
  const tahap = TAHAP_STATUS[berkas.status];
  if (tahap === "pelaksana") return LANGKAH_KEMBALI[entriTerakhir(berkas).tahap ?? "penerimaan"];
  return INDEKS_LANGKAH[tahap];
}

/** Langkah yang sudah dicapai, untuk indikator langkah. */
export function langkahTercapai(berkas: Berkas): boolean[] {
  const indeks = indeksLangkah(berkas);
  return LANGKAH.map((_, n) => n <= indeks);
}

/** Nama depan, tanpa gelar. */
export function namaPendek(nama: string): string {
  return nama.split(",")[0].trim();
}

const LABEL_POSISI: Record<TahapProses, string> = {
  admin: "Tim Administrasi",
  ppk: "PPK",
  ppspm: "PPSPM",
  bendahara: "Bendahara",
  pelaksana: "Pelaksana",
  selesai: "Selesai",
};

/** Nama tahap untuk kalimat, mis. "Di PPSPM 3 hari kerja". */
export function labelTahap(tahap: TahapProses): string {
  return LABEL_POSISI[tahap];
}

/** Di mana berkas fisik berada sekarang. */
export function posisiBerkas(berkas: Berkas): string {
  const posisi = LABEL_POSISI[TAHAP_STATUS[berkas.status]];
  return STATUS_BELUM_DITERIMA.includes(berkas.status) ? `${posisi}, belum diterima` : posisi;
}

export const LABEL_KEMBALI: Record<Tahap, string> = {
  penerimaan: "Dikembalikan saat pemeriksaan kelengkapan",
  ppk: "Dikembalikan oleh PPK",
  ppspm: "Dikembalikan oleh PPSPM",
};

/** Judul entri riwayat. Pengembalian dibedakan menurut asalnya. */
export function labelEntri(entri: EntriRiwayat): string {
  if (entri.jenis === "catatan") return "Catatan pengendalian";
  if (entri.jenis === "dikembalikan") return LABEL_KEMBALI[entri.tahap ?? "penerimaan"];
  return LABEL_STATUS[entri.jenis];
}

/**
 * Catatan PPSPM dari pengembalian terakhir, selama berkas belum lolos PPK lagi.
 * Ditampilkan di atas checklist PPK agar PPK tahu apa yang diperiksa ulang.
 */
export function catatanPPSPMTerbuka(berkas: Berkas): string | null {
  const daftar = riwayatStatus(berkas);
  for (let i = daftar.length - 1; i >= 0; i--) {
    const e = daftar[i];
    if (e.jenis === "diteruskan_ppspm") return null;
    if (e.jenis === "dikembalikan" && e.tahap === "ppspm") return e.keterangan ?? null;
  }
  return null;
}

/** Menutup kalimat dengan titik tanpa menggandakan titik gelar, mis. "S.Tr.Stat.". */
export function denganTitik(teks: string): string {
  return teks.endsWith(".") ? teks : `${teks}.`;
}
