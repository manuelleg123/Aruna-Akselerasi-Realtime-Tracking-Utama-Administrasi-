import { format, parseISO } from "date-fns";
import { HAK_AKSES_BAWAAN } from "@/lib/alur/akses";
import {
  BUTIR_KELENGKAPAN,
  BUTIR_PEMERIKSAAN,
  CATATAN_BELUM_DILAMPIRKAN,
} from "@/lib/alur/checklist";
import type {
  Berkas,
  ButirPemeriksaan,
  DataAruna,
  EntriRiwayat,
  Kelengkapan,
  KodeKelengkapan,
  KodePemeriksaan,
  KodeStatus,
  Pegawai,
  Pemeriksaan,
  Pengguna,
} from "@/lib/alur/tipe";
import { denganTitik } from "@/lib/alur/status";
import { tanggalWIT } from "@/lib/alur/waktu";
import { tambahHariKerja } from "@/lib/hari-kerja";

/*
 * Data dummy tahap tampilan, dipindahkan dari seed prototype v2.
 * Semua tanggal tetap (tidak acak, tidak bergantung hari ini), jadi hasilnya
 * sama di server dan peramban. Data kembali seperti ini setiap halaman dimuat ulang.
 */

export const KEGIATAN_CONTOH = [
  "Survei Harga Perdesaan November",
  "Seruti Triwulan IV 2026",
  "Survei Ubinan Subround III",
  "Pemutakhiran Direktori Usaha",
];

export const DISTRIK_CONTOH = [
  "Teminabuan",
  "Konda",
  "Saifi",
  "Wayer",
  "Seremuk",
  "Kais",
  "Inanwatan",
  "Kokoda",
  "Moswaren",
  "Sawiat",
  "Metemani",
  "Fkour",
];

const PENGGUNA_CONTOH: Pengguna[] = [
  { id: "harry", nama: "Harry Setiawan, SE", jabatan: "PK APBN & PPSPM", role: "pengelola", tim: "Umum" },
  {
    id: "wahyu",
    nama: "Wahyu Gayuh Rizkyanti, S.Tr.Stat.",
    jabatan: "PPK",
    role: "pengelola",
    tim: "Umum",
    ppk: true,
  },
  {
    id: "ikhsan",
    nama: "Choirul Ikhsan, A.Md.Stat.",
    jabatan: "Bendahara Pengeluaran",
    role: "pengelola",
    tim: "Umum",
    bendahara: true,
  },
  { id: "dewi", nama: "Dewi Yarti, S.Tr.Stat.", jabatan: "Kepala Subbagian Umum", role: "kasubbag", tim: "Umum" },
  { id: "cynthia", nama: "Cynthia Pinontoan, SE", jabatan: "Kepala BPS Kabupaten", role: "kepala" },
  { id: "cahyani", nama: "Cahyani Cenra Hasana, SST", jabatan: "PJ Tim Sosial", role: "pj", tim: "Sosial" },
  {
    id: "adi",
    nama: "Adi Saputra Marbun, S.Tr.Stat.",
    jabatan: "Pelaksana, Tim Distribusi",
    role: "pelaksana",
    tim: "Distribusi",
  },
  {
    id: "ailsa",
    nama: "Ailsa Cantika Putri, A.Md.Stat.",
    jabatan: "Pelaksana, Tim Sosial",
    role: "pelaksana",
    tim: "Sosial",
    // Admin awal: ditunjuk dari pegawai, tetap pelaksana di Tim Sosial.
    admin: true,
  },
];

/** Pegawai di seed (urutan dipakai oleh baris SEED di bawah). */
const STAF: Pegawai[] = [
  { nama: "Adi Saputra Marbun, S.Tr.Stat.", tim: "Distribusi" },
  { nama: "Evan Pratama Lewok", tim: "Distribusi" },
  { nama: "Rafael Agintha Tarigan, S.Tr.Stat.", tim: "Distribusi" },
  { nama: "Armiawan Reanindya Febianto, S.Tr.Stat.", tim: "Distribusi" },
  { nama: "Ailsa Cantika Putri, A.Md.Stat.", tim: "Sosial" },
  { nama: "Taufiqqur Ramadhan, S.Tr.Stat.", tim: "Sosial" },
  { nama: "Cahyani Cenra Hasana, SST", tim: "Sosial" },
  { nama: "Ni Made Dwi Novita Sugianthi, A.Md.Stat.", tim: "Produksi" },
  { nama: "Yenny Risamasu, SE", tim: "Produksi" },
  { nama: "Andi Alfitra Putra Fadila, S.Tr.Stat.", tim: "IPDS" },
  { nama: "Emanuel Lega, S.Tr.Stat.", tim: "IPDS" },
  { nama: "Muhammad Hadid, S.Tr.Stat.", tim: "IPDS" },
  { nama: "Natanael Agave Sitorus, S.Tr.Stat", tim: "Nerwilis" },
  { nama: "Wahyu Gayuh Rizkyanti, S.Tr.Stat.", tim: "Umum" },
  { nama: "Harry Setiawan, SE", tim: "Umum" },
];

/** Catatan PPK contoh untuk setiap butir pemeriksaan. */
const CATATAN_CONTOH: Record<KodePemeriksaan, string> = {
  ttd: "Tanda tangan PPK pada SPD belum ada",
  visum: "Visum kampung tujuan belum dicap",
  laporan: "Laporan belum memuat hasil kegiatan per hari",
  dokumentasi: "Foto tidak menunjukkan lokasi kegiatan",
  transportasi: "Nominal tiket speedboat tidak sesuai kuitansi",
  penginapan: "Keterangan tidak menginap belum ditandatangani",
  riil: "Daftar pengeluaran riil belum ditandatangani",
  kuitansi: "Uang harian dihitung melebihi lama perjalanan",
  konsistensi: "Tanggal di SPD berbeda dengan surat tugas",
};

type Langkah = "diterima" | "tolak" | "diperiksa" | "dikembalikan" | "ulang" | "lengkap" | "bayar" | "selesai";

/**
 * Skenario: urutan langkah dan jeda hari kerja sebelum langkah itu
 * (0 = di hari yang sama, sekitar satu jam kemudian).
 * "tolak" = dikembalikan saat penerimaan karena berkas belum lengkap.
 */
const SKENARIO: Record<string, [Langkah, number][]> = {
  A: [["diterima", 0], ["diperiksa", 1], ["lengkap", 0], ["bayar", 2], ["selesai", 3]],
  B: [["diterima", 0], ["diperiksa", 1], ["dikembalikan", 0], ["ulang", 3], ["diperiksa", 1], ["lengkap", 0], ["bayar", 1]],
  C: [["diterima", 0], ["diperiksa", 1], ["dikembalikan", 0]],
  D: [["diterima", 0], ["diperiksa", 1]],
  E: [["diterima", 0]],
  F: [["diterima", 0], ["diperiksa", 1], ["dikembalikan", 0], ["ulang", 2]],
  G: [["diterima", 0], ["diperiksa", 2], ["lengkap", 0]],
  H: [["tolak", 0], ["ulang", 2], ["diperiksa", 1], ["lengkap", 0], ["bayar", 1]],
  I: [["tolak", 0]],
  // Dikembalikan dua kali: saat penerimaan, lalu hasil pemeriksaan PPK.
  J: [["tolak", 0], ["ulang", 2], ["diperiksa", 1], ["dikembalikan", 0]],
};

type BarisSeed = {
  staf: number;
  kegiatan: number;
  mulai: string;
  selesai: string;
  distrik: number;
  /** Hari kerja setelah surat tugas berakhir sampai berkas diserahkan. */
  jeda: number;
  skenario: keyof typeof SKENARIO;
  /** Kekurangan berkas saat penerimaan. */
  kurang?: KodeKelengkapan[];
  /** Temuan pemeriksaan PPK. */
  temuan?: KodePemeriksaan[];
};

const SEED: BarisSeed[] = [
  { staf: 0, kegiatan: 0, mulai: "2026-11-02", selesai: "2026-11-06", distrik: 1, jeda: 3, skenario: "A" },
  { staf: 1, kegiatan: 0, mulai: "2026-11-02", selesai: "2026-11-06", distrik: 2, jeda: 8, skenario: "B", temuan: ["transportasi", "riil"] },
  { staf: 2, kegiatan: 0, mulai: "2026-11-09", selesai: "2026-11-13", distrik: 3, jeda: 4, skenario: "C", temuan: ["visum", "laporan"] },
  { staf: 4, kegiatan: 1, mulai: "2026-11-09", selesai: "2026-11-13", distrik: 0, jeda: 2, skenario: "B", temuan: ["dokumentasi"] },
  { staf: 5, kegiatan: 1, mulai: "2026-11-09", selesai: "2026-11-13", distrik: 4, jeda: 5, skenario: "H", kurang: ["laporan"] },
  { staf: 7, kegiatan: 2, mulai: "2026-11-16", selesai: "2026-11-20", distrik: 5, jeda: 3, skenario: "D" },
  { staf: 9, kegiatan: 3, mulai: "2026-11-16", selesai: "2026-11-19", distrik: 0, jeda: 1, skenario: "G" },
  { staf: 12, kegiatan: 3, mulai: "2026-11-16", selesai: "2026-11-20", distrik: 6, jeda: 6, skenario: "E" },
  { staf: 3, kegiatan: 0, mulai: "2026-11-16", selesai: "2026-11-20", distrik: 8, jeda: 2, skenario: "F", temuan: ["kuitansi"] },
  { staf: 8, kegiatan: 2, mulai: "2026-11-23", selesai: "2026-11-25", distrik: 9, jeda: 3, skenario: "I", kurang: ["dokumentasi", "penginapan"] },
  { staf: 6, kegiatan: 1, mulai: "2026-11-23", selesai: "2026-11-26", distrik: 7, jeda: 2, skenario: "D" },
  { staf: 10, kegiatan: 3, mulai: "2026-11-23", selesai: "2026-11-27", distrik: 10, jeda: 2, skenario: "E" },
  { staf: 11, kegiatan: 3, mulai: "2026-11-02", selesai: "2026-11-05", distrik: 11, jeda: 5, skenario: "B", temuan: ["penginapan", "konsistensi"] },
  { staf: 0, kegiatan: 0, mulai: "2026-11-23", selesai: "2026-11-26", distrik: 1, jeda: 1, skenario: "C", temuan: ["transportasi"] },
  { staf: 1, kegiatan: 0, mulai: "2026-11-23", selesai: "2026-11-27", distrik: 2, jeda: 3, skenario: "E" },
  { staf: 4, kegiatan: 1, mulai: "2026-11-02", selesai: "2026-11-06", distrik: 0, jeda: 4, skenario: "H", kurang: ["transportasi", "riil"] },
  { staf: 7, kegiatan: 2, mulai: "2026-11-02", selesai: "2026-11-06", distrik: 5, jeda: 12, skenario: "B", temuan: ["laporan", "visum"] },
  { staf: 2, kegiatan: 0, mulai: "2026-11-02", selesai: "2026-11-06", distrik: 3, jeda: 3, skenario: "A" },
  // SPJ milik PPK sendiri dan PK APBN sendiri.
  { staf: 13, kegiatan: 3, mulai: "2026-11-30", selesai: "2026-12-03", distrik: 0, jeda: 2, skenario: "E" },
  { staf: 14, kegiatan: 2, mulai: "2026-11-16", selesai: "2026-11-19", distrik: 1, jeda: 2, skenario: "G" },
  { staf: 5, kegiatan: 1, mulai: "2026-11-16", selesai: "2026-11-20", distrik: 4, jeda: 3, skenario: "J", kurang: ["riil"], temuan: ["kuitansi"] },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Waktu ISO dari tanggal dan jam dinding WIT. */
function waktuWIT(tanggal: string, jam: number, menit: number): string {
  return new Date(`${tanggal}T${pad(jam)}:${pad(menit)}:00+09:00`).toISOString();
}

function tambahHK(tanggal: string, n: number): string {
  return format(tambahHariKerja(parseISO(tanggal), n), "yyyy-MM-dd");
}

function buatBerkas(baris: BarisSeed, i: number): Berkas {
  const { nama, tim } = STAF[baris.staf];
  const cari = (id: string) => PENGGUNA_CONTOH.find((u) => u.id === id)!;
  const penerima = (i % 2 === 0 ? cari("harry") : cari("ikhsan")).nama;
  const ppk = cari("wahyu").nama;
  const bendahara = cari("ikhsan").nama;
  const kurang = baris.kurang ?? [];
  const temuan = baris.temuan ?? [];

  let waktu = waktuWIT(tambahHK(baris.selesai, baris.jeda), 8 + (i % 3), (i * 17) % 60);
  const riwayat: EntriRiwayat[] = [];

  SKENARIO[baris.skenario].forEach(([langkah, jeda], j) => {
    if (j > 0) {
      waktu = jeda
        ? waktuWIT(tambahHK(tanggalWIT(waktu), jeda), 9 + ((i + j) % 4), (i * 7 + j * 13) % 60)
        : new Date(new Date(waktu).getTime() + (70 + ((i * 11) % 60)) * 60_000).toISOString();
    }
    const jenis: KodeStatus = langkah === "tolak" ? "dikembalikan" : langkah;
    const olehPPK = ["diperiksa", "dikembalikan", "lengkap"].includes(langkah);
    const oleh =
      langkah === "bayar" || langkah === "selesai" ? bendahara : olehPPK ? ppk : penerima;
    const e: EntriRiwayat = { waktu, jenis, oleh };

    if (langkah === "diterima") e.keterangan = `Diserahkan oleh ${denganTitik(nama)} Kelengkapan berkas lengkap.`;
    if (langkah === "tolak") {
      e.tahap = "penerimaan";
      e.keterangan = `Diserahkan oleh ${denganTitik(nama)} Berkas belum lengkap.`;
      e.butir = kurang.map((kode) => ({ kode, catatan: CATATAN_BELUM_DILAMPIRKAN }));
    }
    if (langkah === "ulang") e.keterangan = `Diserahkan ulang oleh ${denganTitik(nama)} Kelengkapan berkas lengkap.`;
    if (langkah === "dikembalikan") {
      e.tahap = "pemeriksaan";
      e.butir = temuan.map((kode) => ({ kode, catatan: CATATAN_CONTOH[kode] }));
    }
    if (langkah === "lengkap") e.keterangan = "Seluruh butir pemeriksaan sesuai";
    if (langkah === "bayar") e.keterangan = "Diteruskan untuk proses pembayaran";
    if (langkah === "selesai") e.keterangan = "Pembayaran selesai, dinyatakan oleh Bendahara";
    riwayat.push(e);
  });

  const status = riwayat[riwayat.length - 1].jenis as KodeStatus;
  const ditolakSekarang = baris.skenario === "I";

  const kelengkapan = Object.fromEntries(
    BUTIR_KELENGKAPAN.map(({ kode }) => [
      kode,
      ditolakSekarang && kurang.includes(kode)
        ? "tidak"
        : kode === "riil" && !kurang.includes(kode)
          ? "na"
          : "ada",
    ]),
  ) as Kelengkapan;

  const sudahDiperiksa =
    ["A", "B", "C", "F", "G", "H", "J"].includes(baris.skenario) && status !== "diperiksa";
  const pemeriksaan = Object.fromEntries(
    BUTIR_PEMERIKSAAN.map(({ kode }, n): [KodePemeriksaan, ButirPemeriksaan] => {
      if (status === "diperiksa") return [kode, { nilai: n < 4 ? "sesuai" : null }];
      if (!sudahDiperiksa) return [kode, { nilai: null }];
      const bermasalah = temuan.includes(kode);
      if (status === "dikembalikan" && bermasalah) {
        return [kode, { nilai: "perbaikan", catatan: CATATAN_CONTOH[kode] }];
      }
      if (status === "ulang" && bermasalah) {
        return [kode, { nilai: null, catatanSebelumnya: CATATAN_CONTOH[kode] }];
      }
      return [kode, { nilai: kode === "riil" && !bermasalah ? "na" : "sesuai" }];
    }),
  ) as Pemeriksaan;

  return {
    id: `SPJ-26-${String(i + 1).padStart(3, "0")}`,
    pelaksana: nama,
    tim,
    kegiatan: KEGIATAN_CONTOH[baris.kegiatan],
    nomorST: `${101 + i * 2}/ST/XI/2026`,
    mulai: baris.mulai,
    selesai: baris.selesai,
    tujuan: DISTRIK_CONTOH[baris.distrik],
    penyerah: nama,
    penerima,
    status,
    kelengkapan,
    pemeriksaan,
    riwayat,
  };
}

/** Data awal aplikasi di tahap tampilan. Selalu menghasilkan data yang sama. */
export function buatDataAwal(): DataAruna {
  const namaPengguna = new Set(PENGGUNA_CONTOH.map((u) => u.nama));
  return {
    berkas: SEED.map(buatBerkas),
    pengguna: structuredClone(PENGGUNA_CONTOH),
    pegawai: STAF.filter((p) => !namaPengguna.has(p.nama)).map((p) => ({ ...p })),
    hakAkses: structuredClone(HAK_AKSES_BAWAAN),
    kegiatan: [...KEGIATAN_CONTOH],
    distrik: [...DISTRIK_CONTOH],
    urutBerkas: SEED.length + 1,
    urutPengguna: 1,
  };
}

/** Pengguna yang dipakai pratinjau role bila belum memilih: admin awal. */
export const PENGGUNA_PRATINJAU_AWAL = "ailsa";
