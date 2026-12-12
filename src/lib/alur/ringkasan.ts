import { labelButirKelengkapan } from "./checklist";
import { entriTerakhir, posisiBerkas, riwayatStatus, STATUS_LOLOS } from "./status";
import { KODE_STATUS, type Berkas, type EntriRiwayat, type KodeStatus } from "./tipe";
import { batasPemasukan, hariKerjaAntara, hariTerlambat } from "./waktu";

export type InfoBerkas = {
  /** Waktu serah terima pertama. */
  diserahkan: string;
  /** "yyyy-MM-dd". */
  batas: string;
  /** Hari kerja keterlambatan penyerahan pertama. 0 = tepat waktu. */
  terlambat: number;
  terakhir: EntriRiwayat;
  /** Hasil pemeriksaan PPK pertama: true = langsung lengkap, null = belum ada hasil. */
  lolosPertama: boolean | null;
  /** Berkas lengkap saat pertama diserahkan (tidak dikembalikan saat penerimaan). */
  lengkapSaatDiserahkan: boolean;
  /** Hari kerja dari diserahkan sampai dinyatakan lengkap. null = belum lengkap. */
  lamaPenyelesaian: number | null;
  kembaliSaatPenerimaan: number;
  kembaliHasilPemeriksaan: number;
  posisi: string;
};

export function infoBerkas(berkas: Berkas): InfoBerkas {
  const daftar = riwayatStatus(berkas);
  const pertama = daftar[0];
  const hasilPertama = daftar.find(
    (e) => e.jenis === "lengkap" || (e.jenis === "dikembalikan" && e.tahap === "pemeriksaan"),
  );
  const lengkap = daftar.find((e) => e.jenis === "lengkap");
  const kembali = daftar.filter((e) => e.jenis === "dikembalikan");

  return {
    diserahkan: pertama.waktu,
    batas: batasPemasukan(berkas.selesai),
    terlambat: hariTerlambat(berkas.selesai, pertama.waktu),
    terakhir: entriTerakhir(berkas),
    lolosPertama: hasilPertama ? hasilPertama.jenis === "lengkap" : null,
    lengkapSaatDiserahkan: pertama.jenis !== "dikembalikan",
    lamaPenyelesaian: lengkap ? hariKerjaAntara(pertama.waktu, lengkap.waktu) : null,
    kembaliSaatPenerimaan: kembali.filter((e) => e.tahap === "penerimaan").length,
    kembaliHasilPemeriksaan: kembali.filter((e) => e.tahap !== "penerimaan").length,
    posisi: posisiBerkas(berkas),
  };
}

/** Ambang contoh "perlu perhatian", dalam hari kerja di satu tahap. */
export const AMBANG_PERHATIAN = { pengelola: 2, pelaksana: 3 } as const;

/** Alasan berkas perlu ditindaklanjuti, atau null bila masih wajar. */
export function perluPerhatian(berkas: Berkas, sekarang: string | Date): string | null {
  const n = hariKerjaAntara(entriTerakhir(berkas).waktu, sekarang);
  const { pengelola, pelaksana } = AMBANG_PERHATIAN;
  switch (berkas.status) {
    case "diterima":
    case "ulang":
      return n > pengelola ? `Menunggu pemeriksaan PPK ${n} hari kerja` : null;
    case "diperiksa":
      return n > pengelola ? `Pemeriksaan PPK berjalan ${n} hari kerja` : null;
    case "dikembalikan":
      return n > pelaksana ? `Belum diserahkan ulang ${n} hari kerja` : null;
    case "lengkap":
      return n > pengelola ? `Lengkap, belum diteruskan ${n} hari kerja` : null;
    default:
      return null;
  }
}

/** Kondisi awal dan target indikator utama (dari rancangan ARUNA). */
export const KONDISI_AWAL_LOLOS_PERTAMA = 0.193;
export const TARGET_LOLOS_PERTAMA = 0.7;

export type Rasio = { jumlah: number; dari: number };

export type RingkasanDashboard = {
  totalBerkas: number;
  berkasBerjalan: number;
  perhatian: { berkas: Berkas; alasan: string }[];
  lolosPertama: Rasio;
  lengkapSaatDiserahkan: Rasio;
  tepatWaktu: Rasio;
  rataLamaPenyelesaian: { nilai: number | null; jumlahBerkas: number };
  perStatus: { status: KodeStatus; jumlah: number }[];
  kekuranganTersering: { kode: string; label: string; jumlah: number }[];
  perKegiatan: {
    kegiatan: string;
    berkas: number;
    lengkap: number;
    dikembalikan: number;
    terlambat: number;
  }[];
};

export function ringkasDashboard(
  semua: readonly Berkas[],
  sekarang: string | Date,
): RingkasanDashboard {
  const info = new Map(semua.map((b) => [b.id, infoBerkas(b)]));
  const ambil = (b: Berkas) => info.get(b.id)!;

  const diperiksa = semua.filter((b) => ambil(b).lolosPertama !== null);
  const lama = semua
    .map((b) => ambil(b).lamaPenyelesaian)
    .filter((n): n is number => n !== null);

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
    berkasBerjalan: semua.filter((b) => !STATUS_LOLOS.includes(b.status)).length,
    perhatian: semua
      .map((berkas) => ({ berkas, alasan: perluPerhatian(berkas, sekarang) }))
      .filter((x): x is { berkas: Berkas; alasan: string } => x.alasan !== null),
    lolosPertama: {
      jumlah: diperiksa.filter((b) => ambil(b).lolosPertama).length,
      dari: diperiksa.length,
    },
    lengkapSaatDiserahkan: {
      jumlah: semua.filter((b) => ambil(b).lengkapSaatDiserahkan).length,
      dari: semua.length,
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
        lengkap: daftar.filter((b) => STATUS_LOLOS.includes(b.status)).length,
        dikembalikan: daftar.filter((b) => b.status === "dikembalikan").length,
        terlambat: daftar.filter((b) => ambil(b).terlambat > 0).length,
      };
    }),
  };
}
