import { labelButirKelengkapan } from "./checklist";
import { entriTerakhir, posisiBerkas, riwayatStatus, STATUS_LOLOS_PPK } from "./status";
import { KALENDER_BAWAAN, type Kalender } from "./kalender";
import { tertahan, type Perhatian } from "./tahap";
import {
  KODE_STATUS,
  TAHAP_KEMBALI,
  type Berkas,
  type EntriRiwayat,
  type KodeStatus,
  type Tahap,
} from "./tipe";
import { batasPemasukan, hariKerjaAntara, hariTerlambat } from "./waktu";

export { BATAS_TAHAP, tertahan, type Perhatian } from "./tahap";

export type InfoBerkas = {
  /** Waktu serah terima pertama. */
  diserahkan: string;
  /** "yyyy-MM-dd". */
  batas: string;
  /** Hari kerja keterlambatan penyerahan pertama. 0 = tepat waktu. */
  terlambat: number;
  terakhir: EntriRiwayat;
  /** Hasil pemeriksaan PPK pertama: true = langsung diteruskan ke PPSPM, null = belum ada hasil. */
  lolosPertama: boolean | null;
  /**
   * Hasil pemeriksaan kelengkapan pertama: true = langsung diteruskan ke PPK,
   * false = dikembalikan, null = belum ada hasil.
   */
  lengkapSaatDiserahkan: boolean | null;
  /** Hari kerja dari diserahkan sampai lolos pemeriksaan PPK. null = belum lolos. */
  lamaPenyelesaian: number | null;
  /** Jumlah pengembalian menurut asalnya. */
  kembali: Record<Tahap, number>;
  posisi: string;
};

const hasilKe = (daftar: EntriRiwayat[], lolos: KodeStatus, tahap: Tahap) =>
  daftar.find((e) => e.jenis === lolos || (e.jenis === "dikembalikan" && e.tahap === tahap));

export function infoBerkas(berkas: Berkas, kalender: Kalender = KALENDER_BAWAAN): InfoBerkas {
  const daftar = riwayatStatus(berkas);
  const pertama = daftar[0];
  const hasilPPK = hasilKe(daftar, "diteruskan_ppspm", "ppk");
  const hasilKelengkapan = hasilKe(daftar, "diteruskan_ppk", "penerimaan");
  const lolosPPK = daftar.find((e) => e.jenis === "diteruskan_ppspm");
  const kembali = daftar.filter((e) => e.jenis === "dikembalikan");

  return {
    diserahkan: pertama.waktu,
    batas: batasPemasukan(berkas.selesai, kalender),
    terlambat: hariTerlambat(berkas.selesai, pertama.waktu, kalender),
    terakhir: entriTerakhir(berkas),
    lolosPertama: hasilPPK ? hasilPPK.jenis === "diteruskan_ppspm" : null,
    lengkapSaatDiserahkan: hasilKelengkapan ? hasilKelengkapan.jenis === "diteruskan_ppk" : null,
    lamaPenyelesaian: lolosPPK ? hariKerjaAntara(pertama.waktu, lolosPPK.waktu, kalender) : null,
    kembali: Object.fromEntries(
      TAHAP_KEMBALI.map((t) => [t, kembali.filter((e) => e.tahap === t).length]),
    ) as Record<Tahap, number>,
    posisi: posisiBerkas(berkas),
  };
}

export function perluPerhatian(
  berkas: Berkas,
  sekarang: string | Date,
  kalender: Kalender = KALENDER_BAWAAN,
): string | null {
  return tertahan(berkas, sekarang, kalender)?.alasan ?? null;
}

/**
 * Semua berkas yang perlu perhatian, dari yang paling lama tertahan. Dipakai
 * dashboard dan saringan "Perlu perhatian" di Daftar Pengajuan Berkas agar
 * jumlahnya sama.
 */
export function daftarPerhatian(
  semua: readonly Berkas[],
  sekarang: string | Date,
  kalender: Kalender = KALENDER_BAWAAN,
): Perhatian[] {
  return semua
    .map((b) => tertahan(b, sekarang, kalender))
    .filter((x): x is Perhatian => x !== null)
    .sort((a, b) => b.hari - a.hari || a.berkas.id.localeCompare(b.berkas.id));
}

/** Jumlah berkas yang tampil di "Perlu perhatian" dashboard (paling banyak 10). */
export const BATAS_PERHATIAN_DASHBOARD = 5;

/** Kondisi awal dan target indikator utama (dari rancangan ARUNA). */
export const KONDISI_AWAL_LOLOS_PERTAMA = 0.193;
export const TARGET_LOLOS_PERTAMA = 0.7;

export type Rasio = { jumlah: number; dari: number };

export type RingkasanDashboard = {
  totalBerkas: number;
  berkasBerjalan: number;
  /** Urut dari yang paling lama tertahan. */
  perhatian: Perhatian[];
  lolosPertama: Rasio;
  lengkapSaatDiserahkan: Rasio;
  tepatWaktu: Rasio;
  rataLamaPenyelesaian: { nilai: number | null; jumlahBerkas: number };
  perStatus: { status: KodeStatus; jumlah: number }[];
  kekuranganTersering: { kode: string; label: string; jumlah: number }[];
  perKegiatan: {
    kegiatan: string;
    berkas: number;
    /** Status Diteruskan ke PPSPM sampai Selesai. */
    lolosPPK: number;
    dikembalikan: number;
    terlambat: number;
  }[];
};

export function ringkasDashboard(
  semua: readonly Berkas[],
  sekarang: string | Date,
  kalender: Kalender = KALENDER_BAWAAN,
): RingkasanDashboard {
  const info = new Map(semua.map((b) => [b.id, infoBerkas(b, kalender)]));
  const ambil = (b: Berkas) => info.get(b.id)!;

  const diperiksa = semua.filter((b) => ambil(b).lolosPertama !== null);
  const dicekKelengkapan = semua.filter((b) => ambil(b).lengkapSaatDiserahkan !== null);
  const lama = semua.map((b) => ambil(b).lamaPenyelesaian).filter((n): n is number => n !== null);

  const kekurangan = new Map<string, number>();
  for (const b of semua) {
    for (const e of b.riwayat) {
      if (e.tahap !== "penerimaan") continue;
      for (const butir of e.butir ?? []) {
        kekurangan.set(butir.kode, (kekurangan.get(butir.kode) ?? 0) + 1);
      }
    }
  }

  const kegiatan = [...new Set(semua.map((b) => b.kegiatan))];

  return {
    totalBerkas: semua.length,
    berkasBerjalan: semua.filter((b) => b.status !== "selesai").length,
    perhatian: daftarPerhatian(semua, sekarang, kalender),
    lolosPertama: {
      jumlah: diperiksa.filter((b) => ambil(b).lolosPertama).length,
      dari: diperiksa.length,
    },
    lengkapSaatDiserahkan: {
      jumlah: dicekKelengkapan.filter((b) => ambil(b).lengkapSaatDiserahkan).length,
      dari: dicekKelengkapan.length,
    },
    tepatWaktu: {
      jumlah: semua.filter((b) => ambil(b).terlambat === 0).length,
      dari: semua.length,
    },
    rataLamaPenyelesaian: {
      nilai: lama.length ? lama.reduce((a, n) => a + n, 0) / lama.length : null,
      jumlahBerkas: lama.length,
    },
    perStatus: KODE_STATUS.map((status) => ({
      status,
      jumlah: semua.filter((b) => b.status === status).length,
    })),
    kekuranganTersering: [...kekurangan]
      .map(([kode, jumlah]) => ({ kode, label: labelButirKelengkapan(kode), jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah || a.label.localeCompare(b.label)),
    perKegiatan: kegiatan.map((k) => {
      const daftar = semua.filter((b) => b.kegiatan === k);
      return {
        kegiatan: k,
        berkas: daftar.length,
        lolosPPK: daftar.filter((b) => STATUS_LOLOS_PPK.includes(b.status)).length,
        dikembalikan: daftar.filter((b) => b.status === "dikembalikan").length,
        terlambat: daftar.filter((b) => ambil(b).terlambat > 0).length,
      };
    }),
  };
}
