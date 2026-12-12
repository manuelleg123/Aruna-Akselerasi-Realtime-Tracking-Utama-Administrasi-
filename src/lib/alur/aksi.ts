import {
  kelengkapanKurang,
  kelengkapanLengkap,
  pemeriksaanPerluPerbaikan,
  pemeriksaanSesuai,
} from "./checklist";
import type { Berkas, Pengguna } from "./tipe";

export type JenisAksiBerkas =
  | "periksa"
  | "lengkap"
  | "kembalikan"
  | "terimaUlang"
  | "masihKurang"
  | "bayar"
  | "selesai";

export type TombolAksi = {
  jenis: JenisAksiBerkas;
  label: string;
  aktif: boolean;
  /** "utama" untuk langkah maju, "bahaya" untuk pengembalian. */
  gaya: "utama" | "biasa" | "bahaya";
};

export type PanelAksi = {
  tombol: TombolAksi[];
  /** Penjelasan di bawah tombol, mis. kenapa tombol belum aktif. */
  petunjuk?: string;
  /** Pengganti tombol bila pengguna tidak berhak. */
  keterangan?: string;
  /** Boleh mengisi checklist pemeriksaan PPK. */
  ubahPemeriksaan: boolean;
  /** Boleh mengisi ulang checklist kelengkapan (saat serah ulang). */
  ubahKelengkapan: boolean;
  /** Boleh menyimpan catatan pengendalian. */
  catatanPengendalian: boolean;
};

const KETERANGAN_PPK = "Pemeriksaan dokumen dan catatan pemeriksaan dilakukan oleh PPK.";
const KETERANGAN_BENDAHARA = "Status Selesai dinyatakan oleh Bendahara.";
const KETERANGAN_LIHAT = "Anda hanya dapat melihat berkas ini.";

function aksiSerahUlang(berkas: Berkas): Pick<PanelAksi, "tombol" | "petunjuk"> {
  return {
    tombol: [
      {
        jenis: "terimaUlang",
        label: "Terima serah terima ulang",
        aktif: kelengkapanLengkap(berkas.kelengkapan),
        gaya: "utama",
      },
      {
        jenis: "masihKurang",
        label: "Masih belum lengkap",
        aktif: kelengkapanKurang(berkas.kelengkapan),
        gaya: "bahaya",
      },
    ],
    petunjuk:
      "Saat pelaksana menyerahkan ulang, cek lagi kelengkapan berkas di bagian bawah.",
  };
}

/**
 * Tombol aksi yang boleh dilihat `pengguna` untuk `berkas`. Pengelola keuangan
 * boleh menerima dan memeriksa SPJ miliknya sendiri. Pimpinan, penanggung
 * jawab kegiatan, pelaksana, dan admin hanya melihat.
 */
export function panelAksi(pengguna: Pengguna, berkas: Berkas): PanelAksi {
  const pengelola = pengguna.role === "pengelola";
  const kasubbag = pengguna.role === "kasubbag";
  const ppk = pengelola && !!pengguna.ppk;
  const bendahara = pengelola && !!pengguna.bendahara;

  const panel: PanelAksi = {
    tombol: [],
    ubahPemeriksaan: ppk && berkas.status === "diperiksa",
    ubahKelengkapan: (pengelola || kasubbag) && berkas.status === "dikembalikan",
    catatanPengendalian: kasubbag,
  };

  if (!pengelola && !kasubbag) return { ...panel, keterangan: KETERANGAN_LIHAT };

  if (kasubbag) {
    return berkas.status === "dikembalikan" ? { ...panel, ...aksiSerahUlang(berkas) } : panel;
  }

  switch (berkas.status) {
    case "diterima":
    case "ulang":
      return ppk
        ? {
            ...panel,
            tombol: [
              { jenis: "periksa", label: "Mulai pemeriksaan dokumen", aktif: true, gaya: "biasa" },
            ],
          }
        : { ...panel, keterangan: KETERANGAN_PPK };
    case "diperiksa": {
      if (!ppk) return { ...panel, keterangan: KETERANGAN_PPK };
      const sesuai = pemeriksaanSesuai(berkas.pemeriksaan);
      const perbaikan = pemeriksaanPerluPerbaikan(berkas.pemeriksaan);
      return {
        ...panel,
        tombol: [
          { jenis: "lengkap", label: "Nyatakan lengkap", aktif: sesuai, gaya: "utama" },
          {
            jenis: "kembalikan",
            label: "Kembalikan untuk perbaikan",
            aktif: perbaikan,
            gaya: "bahaya",
          },
        ],
        petunjuk: sesuai
          ? "Semua butir pemeriksaan sesuai."
          : perbaikan
            ? "Catatan per butir dikirim sekaligus ke pelaksana."
            : "Periksa semua butir terlebih dahulu.",
      };
    }
    case "dikembalikan":
      return { ...panel, ...aksiSerahUlang(berkas) };
    case "lengkap":
      return {
        ...panel,
        tombol: [
          { jenis: "bayar", label: "Teruskan ke proses pembayaran", aktif: true, gaya: "utama" },
        ],
      };
    case "bayar":
      return bendahara
        ? {
            ...panel,
            tombol: [{ jenis: "selesai", label: "Nyatakan selesai", aktif: true, gaya: "utama" }],
            petunjuk:
              "Nyatakan selesai setelah pembayaran tuntas. SPJ selesai tidak lagi tampil di halaman Lacak SPJ pelaksana.",
          }
        : { ...panel, keterangan: KETERANGAN_BENDAHARA };
    default:
      return panel;
  }
}
