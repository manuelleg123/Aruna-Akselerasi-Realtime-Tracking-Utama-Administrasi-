import { format, parseISO } from "date-fns";
import { HAK_AKSES_BAWAAN } from "@/lib/alur/akses";
import {
  BUTIR_KELENGKAPAN,
  BUTIR_PEMERIKSAAN,
  CATATAN_BELUM_DILAMPIRKAN,
  kelengkapanKosong,
  pemeriksaanKosong,
  siapkanKelengkapanUlang,
  siapkanPemeriksaanUlang,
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
 * Data dummy tahap tampilan, mengikuti alur issue #11 (dengan PPSPM).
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
  {
    id: "harry",
    nama: "Harry Setiawan, SE",
    jabatan: "PK APBN & PPSPM",
    role: "pengelola",
    tim: "Umum",
    ppspm: true,
  },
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
  {
    id: "dewi",
    nama: "Dewi Yarti, S.Tr.Stat.",
    jabatan: "Kepala Subbagian Umum",
    role: "kasubbag",
    tim: "Umum",
  },
  { id: "cynthia", nama: "Cynthia Pinontoan, SE", jabatan: "Kepala BPS Kabupaten", role: "kepala" },
  {
    id: "cahyani",
    nama: "Cahyani Cenra Hasana, SST",
    jabatan: "PJ Tim Sosial",
    role: "pj",
    tim: "Sosial",
  },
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

/** Pegawai di seed. Pelaksana berkas ke-i adalah STAF[i % 15]. */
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

/** Catatan PPSPM contoh saat mengembalikan berkas. */
const CATATAN_PPSPM = [
  "Kode akun pada kuitansi tidak sesuai DIPA.",
  "Sisa pagu kegiatan tidak mencukupi uang harian, minta revisi rincian biaya.",
  "Nomor surat tugas di kuitansi berbeda dengan SPD.",
];

/** Kekurangan berkas contoh saat pemeriksaan kelengkapan, bergilir per berkas. */
const POLA_KURANG: KodeKelengkapan[][] = [
  ["laporan"],
  ["dokumentasi", "penginapan"],
  ["transportasi", "riil"],
  ["kuitansi"],
  ["spd"],
];

/** Temuan PPK contoh, bergilir per berkas. */
const POLA_TEMUAN: KodePemeriksaan[][] = [
  ["transportasi", "riil"],
  ["visum", "laporan"],
  ["dokumentasi"],
  ["kuitansi"],
  ["penginapan", "konsistensi"],
  ["ttd"],
];

/** Satu langkah di skenario, sama dengan tombol di detail berkas. */
type Langkah =
  | "terima"
  | "periksa"
  | "kembaliAdm"
  | "ulang"
  | "teruskanPPK"
  | "terimaPPK"
  | "kembaliPPK"
  | "teruskanPPSPM"
  | "terimaPPSPM"
  | "kembaliPPSPM"
  | "teruskanBdh"
  | "terimaBdh"
  | "selesai";

/** [langkah, jeda hari kerja sebelum langkah itu]. 0 = di hari yang sama, sekitar satu jam kemudian. */
type Jejak = [Langkah, number][];

const ADM: Jejak = [
  ["periksa", 0],
  ["teruskanPPK", 1],
];
const PPK: Jejak = [
  ["terimaPPK", 1],
  ["teruskanPPSPM", 1],
];
const SPM: Jejak = [
  ["terimaPPSPM", 1],
  ["teruskanBdh", 1],
];
const BAYAR: Jejak = [
  ["terimaBdh", 1],
  ["selesai", 2],
];
const AWAL: Jejak = [["terima", 0]];
const K_ADM: Jejak = [...AWAL, ["periksa", 0], ["kembaliAdm", 0]];
const K_PPK: Jejak = [...AWAL, ...ADM, ["terimaPPK", 1], ["kembaliPPK", 1]];
const K_SPM: Jejak = [...AWAL, ...ADM, ...PPK, ["terimaPPSPM", 1], ["kembaliPPSPM", 1]];

/** Skenario berkas. Setiap status punya minimal satu berkas di data awal. */
const SKENARIO = {
  selesai: [...AWAL, ...ADM, ...PPK, ...SPM, ...BAYAR],
  proses: [...AWAL, ...ADM, ...PPK, ...SPM, BAYAR[0]],
  bendahara: [...AWAL, ...ADM, ...PPK, ...SPM],
  spm: [...AWAL, ...ADM, ...PPK, SPM[0]],
  ppspm: [...AWAL, ...ADM, ...PPK],
  ppk: [...AWAL, ...ADM, PPK[0]],
  keppk: [...AWAL, ...ADM],
  periksa: [...AWAL, ADM[0]],
  terima: AWAL,
  // PPK lama memeriksa: kunjungan PPK melebihi batas 5 hari kerja.
  lambatPPK: [...AWAL, ...ADM, ["terimaPPK", 3], ["teruskanPPSPM", 4], ...SPM, ...BAYAR],
  // Dikembalikan saat pemeriksaan kelengkapan.
  kAdm: K_ADM,
  kAdmU: [...K_ADM, ["ulang", 2]],
  kAdmP: [...K_ADM, ["ulang", 2], ...ADM, PPK[0]],
  kAdmF: [...K_ADM, ["ulang", 2], ...ADM, ...PPK, ...SPM, ...BAYAR],
  // Dikembalikan oleh PPK.
  kPPK: K_PPK,
  kPPKU: [...K_PPK, ["ulang", 3], ADM[0]],
  kPPKF: [...K_PPK, ["ulang", 3], ...ADM, ...PPK, ...SPM, BAYAR[0]],
  // Dikembalikan oleh PPSPM.
  kSPM: K_SPM,
  kSPMU: [...K_SPM, ["ulang", 2]],
  kSPMP: [...K_SPM, ["ulang", 2], ...ADM, PPK[0]],
  kSPMF: [...K_SPM, ["ulang", 2], ...ADM, ...PPK, ...SPM, ...BAYAR],
  // Dikembalikan dua kali: saat pemeriksaan kelengkapan, lalu oleh PPK.
  ganda: [...K_ADM, ["ulang", 2], ...ADM, ["terimaPPK", 1], ["kembaliPPK", 1]],
} satisfies Record<string, Jejak>;

type Skenario = keyof typeof SKENARIO;

/** Berkas yang sudah selesai, dari surat tugas yang paling lama berakhir. */
const URUTAN_SELESAI: Skenario[] = [
  "selesai",
  "selesai",
  "kAdmF",
  "selesai",
  "lambatPPK",
  "kSPMF",
  "selesai",
  "selesai",
  "selesai",
  "kAdmF",
  "selesai",
  "lambatPPK",
  "selesai",
  "kSPMF",
  "selesai",
  "selesai",
  "kAdmF",
  "selesai",
  "selesai",
  "lambatPPK",
  "selesai",
  "kSPMF",
  "selesai",
  "selesai",
  "selesai",
];

/** Berkas yang masih berjalan, lebih baru dari yang sudah selesai. */
const URUTAN_BERJALAN: Skenario[] = [
  "kPPKF",
  "proses",
  "ganda",
  "proses",
  "bendahara",
  "kSPMP",
  "proses",
  "kAdmU",
  "bendahara",
  "kPPK",
  "spm",
  "kAdmP",
  "kSPM",
  "proses",
  "kPPKU",
  "ppspm",
  "kAdm",
  "spm",
  "ppk",
  "kSPMU",
  "keppk",
  "bendahara",
  "ppspm",
  "ppk",
  "periksa",
  "kAdm",
  "keppk",
  "terima",
  "periksa",
  "terima",
];

const URUTAN = [...URUTAN_SELESAI, ...URUTAN_BERJALAN];

/** Hari kerja dari surat tugas berakhir sampai diserahkan, bergilir (ada yang terlambat). */
const POLA_JEDA = [2, 3, 1, 4, 6, 2, 3, 8, 2, 5, 3, 1];

const pad = (n: number) => String(n).padStart(2, "0");

/** Waktu ISO dari tanggal dan jam dinding WIT. */
function waktuWIT(tanggal: string, jam: number, menit: number): string {
  return new Date(`${tanggal}T${pad(jam)}:${pad(menit)}:00+09:00`).toISOString();
}

function tambahHK(tanggal: string, n: number): string {
  return format(tambahHariKerja(parseISO(tanggal), n), "yyyy-MM-dd");
}

/** Tanggal surat tugas berakhir: berkas selesai tiap 2 hari kerja, berkas berjalan dua per hari kerja. */
function selesaiSuratTugas(i: number): string {
  const n = URUTAN_SELESAI.length;
  return i < n ? tambahHK("2026-09-14", i * 2) : tambahHK("2026-11-23", Math.floor((i - n) / 2));
}

/** Kelengkapan terisi: semua ada, pengeluaran riil tidak berlaku. `kurang` ditandai tidak ada. */
function kelengkapanTerisi(kurang: readonly KodeKelengkapan[] = []): Kelengkapan {
  return Object.fromEntries(
    BUTIR_KELENGKAPAN.map(({ kode }) => [
      kode,
      kurang.includes(kode) ? "tidak" : kode === "riil" ? "na" : "ada",
    ]),
  ) as Kelengkapan;
}

/** Pemeriksaan PPK terisi: `temuan` perlu perbaikan, sisanya sesuai (riil N/A). */
function pemeriksaanTerisi(
  lama: Pemeriksaan,
  temuan: readonly KodePemeriksaan[] = [],
): Pemeriksaan {
  return Object.fromEntries(
    BUTIR_PEMERIKSAAN.map(({ kode }): [KodePemeriksaan, ButirPemeriksaan] => [
      kode,
      temuan.includes(kode)
        ? { nilai: "perbaikan", catatan: CATATAN_CONTOH[kode] }
        : { ...lama[kode], nilai: kode === "riil" ? "na" : "sesuai" },
    ]),
  ) as Pemeriksaan;
}

const STATUS_LANGKAH: Record<Langkah, KodeStatus> = {
  terima: "diterima",
  periksa: "diperiksa",
  kembaliAdm: "dikembalikan",
  ulang: "ulang",
  teruskanPPK: "diteruskan_ppk",
  terimaPPK: "diperiksa_ppk",
  kembaliPPK: "dikembalikan",
  teruskanPPSPM: "diteruskan_ppspm",
  terimaPPSPM: "penerbitan_spm",
  kembaliPPSPM: "dikembalikan",
  teruskanBdh: "diteruskan_bendahara",
  terimaBdh: "proses_pembayaran",
  selesai: "selesai",
};

/**
 * Membangun satu berkas dengan menjalankan skenarionya langkah demi langkah,
 * memakai aturan yang sama dengan tombol di detail berkas (`jalankanAksi`).
 */
function buatBerkas(skenario: Skenario, i: number): Berkas {
  const { nama, tim } = STAF[i % STAF.length];
  const cari = (id: string) => PENGGUNA_CONTOH.find((u) => u.id === id)!.nama;
  const penerima = i % 2 === 0 ? cari("harry") : cari("ikhsan");
  const pelaku: Record<Langkah, string> = {
    terima: penerima,
    periksa: penerima,
    kembaliAdm: penerima,
    ulang: penerima,
    teruskanPPK: penerima,
    terimaPPK: cari("wahyu"),
    kembaliPPK: cari("wahyu"),
    teruskanPPSPM: cari("wahyu"),
    terimaPPSPM: cari("harry"),
    kembaliPPSPM: cari("harry"),
    teruskanBdh: cari("harry"),
    terimaBdh: cari("ikhsan"),
    selesai: cari("ikhsan"),
  };
  const kurang = POLA_KURANG[i % POLA_KURANG.length];
  const temuan = POLA_TEMUAN[i % POLA_TEMUAN.length];
  const selesaiST = selesaiSuratTugas(i);
  const mulaiST = tambahHK(selesaiST, -(2 + (i % 3)));

  let kelengkapan = kelengkapanKosong();
  let pemeriksaan = pemeriksaanKosong();
  let waktu = waktuWIT(
    tambahHK(selesaiST, POLA_JEDA[i % POLA_JEDA.length]),
    8 + (i % 3),
    (i * 17) % 60,
  );
  const riwayat: EntriRiwayat[] = [];

  SKENARIO[skenario].forEach(([langkah, jeda], j) => {
    if (j > 0) {
      // Sebagian berkas sehari lebih lama di langkah yang berjeda, agar rata-ratanya bervariasi.
      const hari = jeda && jeda + ((i + j) % 5 === 0 ? 1 : 0);
      waktu = hari
        ? waktuWIT(tambahHK(tanggalWIT(waktu), hari), 9 + ((i + j) % 4), (i * 7 + j * 13) % 60)
        : new Date(new Date(waktu).getTime() + (70 + ((i * 11) % 60)) * 60_000).toISOString();
    }
    const e: EntriRiwayat = { waktu, jenis: STATUS_LANGKAH[langkah], oleh: pelaku[langkah] };
    switch (langkah) {
      case "terima":
        e.keterangan = `Diserahkan oleh ${denganTitik(nama)}`;
        break;
      case "kembaliAdm":
        kelengkapan = kelengkapanTerisi(kurang);
        e.tahap = "penerimaan";
        e.keterangan = "Berkas belum lengkap.";
        e.butir = kurang.map((kode) => ({ kode, catatan: CATATAN_BELUM_DILAMPIRKAN }));
        break;
      case "ulang":
        kelengkapan = siapkanKelengkapanUlang(kelengkapan);
        pemeriksaan = siapkanPemeriksaanUlang(pemeriksaan);
        e.keterangan = `Diserahkan ulang oleh ${denganTitik(nama)}`;
        break;
      case "teruskanPPK":
        kelengkapan = kelengkapanTerisi();
        e.keterangan = "Kelengkapan berkas lengkap.";
        break;
      case "kembaliPPK":
        pemeriksaan = pemeriksaanTerisi(pemeriksaan, temuan);
        e.tahap = "ppk";
        e.butir = temuan.map((kode) => ({ kode, catatan: CATATAN_CONTOH[kode] }));
        break;
      case "teruskanPPSPM":
        pemeriksaan = pemeriksaanTerisi(pemeriksaan);
        e.keterangan = "Seluruh butir pemeriksaan PPK sesuai.";
        break;
      case "kembaliPPSPM":
        e.tahap = "ppspm";
        e.keterangan = CATATAN_PPSPM[i % CATATAN_PPSPM.length];
        break;
      case "teruskanBdh":
        e.keterangan = "SPM terbit.";
        break;
      case "selesai":
        e.keterangan = "Pembayaran selesai, dinyatakan oleh Bendahara.";
        break;
    }
    riwayat.push(e);
  });

  const status = riwayat[riwayat.length - 1].jenis as KodeStatus;
  // Pemeriksaan yang sedang berjalan: sebagian butir sudah diisi.
  if (status === "diperiksa") {
    kelengkapan = Object.fromEntries(
      BUTIR_KELENGKAPAN.map(({ kode }, n) => [kode, kelengkapan[kode] ?? (n < 5 ? "ada" : null)]),
    ) as Kelengkapan;
  }
  if (status === "diperiksa_ppk") {
    pemeriksaan = Object.fromEntries(
      BUTIR_PEMERIKSAAN.map(({ kode }, n) => [
        kode,
        pemeriksaan[kode].nilai === null && n < 4
          ? { ...pemeriksaan[kode], nilai: "sesuai" }
          : pemeriksaan[kode],
      ]),
    ) as Pemeriksaan;
  }

  return {
    id: `SPJ-26-${String(i + 1).padStart(3, "0")}`,
    pelaksana: nama,
    tim,
    kegiatan: KEGIATAN_CONTOH[i % KEGIATAN_CONTOH.length],
    nomorST: `${101 + i * 2}/ST/${selesaiST < "2026-11-01" ? "X" : selesaiST < "2026-12-01" ? "XI" : "XII"}/2026`,
    mulai: mulaiST,
    selesai: selesaiST,
    tujuan: DISTRIK_CONTOH[i % DISTRIK_CONTOH.length],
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
    berkas: URUTAN.map(buatBerkas),
    pengguna: structuredClone(PENGGUNA_CONTOH),
    pegawai: STAF.filter((p) => !namaPengguna.has(p.nama)).map((p) => ({ ...p })),
    hakAkses: structuredClone(HAK_AKSES_BAWAAN),
    kegiatan: [...KEGIATAN_CONTOH],
    distrik: [...DISTRIK_CONTOH],
    urutBerkas: URUTAN.length + 1,
    urutPengguna: 1,
  };
}

/** Pengguna yang dipakai pratinjau role bila belum memilih: admin awal. */
export const PENGGUNA_PRATINJAU_AWAL = "ailsa";
