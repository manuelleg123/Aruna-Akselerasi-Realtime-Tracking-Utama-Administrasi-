import {
  labelTahap,
  riwayatStatus,
  STATUS_BELUM_DITERIMA,
  TAHAP_STATUS,
  type TahapProses,
} from "./status";
import { BATAS_WAKTU_BAWAAN, KALENDER_BAWAAN, type Kalender } from "./kalender";
import type { Berkas, KodeStatus } from "./tipe";
import { hariKerjaAntara } from "./waktu";

/** Tahap yang punya batas waktu (semua selain Selesai). */
export type TahapBerbatas = Exclude<TahapProses, "selesai">;

/**
 * Batas wajar per tahap dalam hari kerja (keputusan Kasubbag Umum 24 Des 2026).
 * Berkas masuk "Perlu perhatian" bila lamanya di tahap itu melebihi batas.
 * Urutan ini juga urutan baris "Lama proses per tahap" di dashboard.
 * Nilai di sini bawaan; di aplikasi batasnya dari tabel batas_waktu (`Kalender`).
 */
export const BATAS_TAHAP: readonly { tahap: TahapBerbatas; label: string; batas: number }[] = [
  { tahap: "admin", label: "Tim Administrasi", batas: BATAS_WAKTU_BAWAAN.admin },
  { tahap: "ppk", label: "PPK", batas: BATAS_WAKTU_BAWAAN.ppk },
  { tahap: "ppspm", label: "PPSPM", batas: BATAS_WAKTU_BAWAAN.ppspm },
  { tahap: "bendahara", label: "Bendahara", batas: BATAS_WAKTU_BAWAAN.bendahara },
  { tahap: "pelaksana", label: "Pelaksana (perbaikan)", batas: BATAS_WAKTU_BAWAAN.pelaksana },
];

export function batasTahap(tahap: TahapBerbatas, kalender: Kalender = KALENDER_BAWAAN): number {
  return kalender.batas[tahap];
}

/** `BATAS_TAHAP` dengan batas dari kalender (tabel batas_waktu), urutan dan label sama. */
export function batasTahapDari(
  kalender: Kalender,
): { tahap: TahapBerbatas; label: string; batas: number }[] {
  return BATAS_TAHAP.map((t) => ({ ...t, batas: batasTahap(t.tahap, kalender) }));
}

/** Satu kali berkas berada di sebuah tahap, dari masuk sampai keluar. */
export type Kunjungan = {
  tahap: TahapProses;
  /** Waktu masuk tahap (kolom "Mulai dihitung"). */
  mulai: string;
  /** Waktu keluar tahap. null = masih di tahap ini. */
  selesai: string | null;
};

/**
 * Kunjungan berkas ke setiap tahap, urut waktu. Kunjungan baru dimulai saat
 * tahapnya berganti, jadi menekan tombol terima di tahap yang sama tidak
 * mengulang hitungan dari nol. Berkas yang dua kali masuk ke tahap yang sama
 * punya dua kunjungan.
 */
export function kunjunganTahap(berkas: Berkas): Kunjungan[] {
  const hasil: Kunjungan[] = [];
  for (const e of riwayatStatus(berkas)) {
    const tahap = TAHAP_STATUS[e.jenis as KodeStatus];
    const kini = hasil[hasil.length - 1];
    if (kini?.tahap === tahap) continue;
    if (kini) kini.selesai = e.waktu;
    hasil.push({ tahap, mulai: e.waktu, selesai: null });
  }
  return hasil;
}

const KEADAAN: Partial<Record<KodeStatus, string>> = {
  diterima: "belum diperiksa",
  ulang: "belum diperiksa",
  diperiksa: "sedang diperiksa kelengkapannya",
  diperiksa_ppk: "sedang diperiksa",
  penerbitan_spm: "penerbitan SPM",
  proses_pembayaran: "proses pembayaran",
};

/** Berkas yang perlu ditindaklanjuti, dengan alasan dan lama di tahap sekarang (hari kerja). */
export type Perhatian = { berkas: Berkas; alasan: string; hari: number };

/**
 * Berkas yang sudah melebihi batas tahapnya, dihitung sejak berkas masuk ke
 * tahap itu. null bila masih wajar atau sudah Selesai.
 */
export function tertahan(
  berkas: Berkas,
  sekarang: string | Date,
  kalender: Kalender = KALENDER_BAWAAN,
): Perhatian | null {
  const kini = kunjunganTahap(berkas).at(-1);
  if (!kini || kini.tahap === "selesai") return null;
  const hari = hariKerjaAntara(kini.mulai, sekarang, kalender);
  if (hari <= batasTahap(kini.tahap, kalender)) return null;
  const keadaan = STATUS_BELUM_DITERIMA.includes(berkas.status)
    ? "belum diterima"
    : KEADAAN[berkas.status];
  const alasan =
    kini.tahap === "pelaksana"
      ? `Belum diserahkan ulang ${hari} hari kerja`
      : `Di ${labelTahap(kini.tahap)} ${hari} hari kerja, ${keadaan}`;
  return { berkas, alasan, hari };
}

export type LamaTahap = {
  tahap: TahapBerbatas;
  label: string;
  batas: number;
  /** Rata-rata hari kerja kunjungan yang sudah selesai. null = belum ada data. */
  rata: number | null;
  /** Jumlah kunjungan selesai yang dirata-rata. */
  kunjungan: number;
};

/**
 * Rata-rata lama setiap tahap untuk blok "Lama proses per tahap" di dashboard.
 * Hanya kunjungan yang sudah selesai yang dihitung; kunjungan yang masih
 * berjalan dipantau lewat "Perlu perhatian".
 */
export function lamaProsesPerTahap(
  semua: readonly Berkas[],
  kalender: Kalender = KALENDER_BAWAAN,
): LamaTahap[] {
  const lama = new Map<TahapProses, number[]>();
  for (const b of semua) {
    for (const k of kunjunganTahap(b)) {
      if (k.selesai === null) continue;
      lama.set(k.tahap, [
        ...(lama.get(k.tahap) ?? []),
        hariKerjaAntara(k.mulai, k.selesai, kalender),
      ]);
    }
  }
  return batasTahapDari(kalender).map(({ tahap, label, batas }) => {
    const daftar = lama.get(tahap) ?? [];
    return {
      tahap,
      label,
      batas,
      rata: daftar.length ? daftar.reduce((a, n) => a + n, 0) / daftar.length : null,
      kunjungan: daftar.length,
    };
  });
}
