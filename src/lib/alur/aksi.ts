import {
  kelengkapanKurang,
  kelengkapanLengkap,
  pemeriksaanPerluPerbaikan,
  pemeriksaanSesuai,
} from "./checklist";
import type { Berkas, KodeStatus, Pengguna } from "./tipe";

/** Tombol perpindahan status berkas (tabel "Perpindahan status" issue #11). */
export type JenisAksiBerkas =
  | "periksaKelengkapan"
  | "teruskanPPK"
  | "kembalikanKelengkapan"
  | "terimaUlang"
  | "terimaPPK"
  | "teruskanPPSPM"
  | "kembalikanPPK"
  | "terimaPPSPM"
  | "teruskanBendahara"
  | "kembalikanPPSPM"
  | "terimaBendahara"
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
  /** Boleh mengisi checklist kelengkapan (Tim Administrasi, status Diperiksa). */
  ubahKelengkapan: boolean;
  /** Boleh mengisi checklist pemeriksaan PPK (PPK, status Diperiksa PPK). */
  ubahPemeriksaan: boolean;
  /** Boleh menulis catatan pengembalian PPSPM (PPSPM, status Penerbitan SPM). */
  catatanPPSPM: boolean;
  /** Boleh menyimpan catatan pengendalian (Kasubbag Umum dan Kepala BPS, keputusan desain nomor 11). */
  catatanPengendalian: boolean;
};

/** Pengganti tombol untuk pengguna yang tidak berhak, per status. */
const KETERANGAN: Record<KodeStatus, string | undefined> = {
  diterima: "Menunggu pemeriksaan kelengkapan oleh Tim Administrasi.",
  ulang: "Menunggu pemeriksaan kelengkapan oleh Tim Administrasi.",
  diperiksa: "Kelengkapan sedang diperiksa Tim Administrasi.",
  dikembalikan: "Menunggu pelaksana menyerahkan ulang berkas ke Tim Administrasi.",
  diteruskan_ppk: "Menunggu diterima oleh PPK.",
  diperiksa_ppk: "Sedang diperiksa PPK.",
  diteruskan_ppspm: "Menunggu diterima oleh PPSPM.",
  penerbitan_spm: "Dalam penerbitan SPM oleh PPSPM.",
  diteruskan_bendahara: "Menunggu diterima oleh Bendahara.",
  proses_pembayaran: "Pembayaran sedang diproses. Status Selesai dinyatakan oleh Bendahara.",
  selesai: undefined,
};

/** Tim Administrasi: pengguna yang boleh menerima berkas (Pengelola keuangan dan Kasubbag Umum). */
export function timAdministrasi(pengguna: Pengguna): boolean {
  return pengguna.role === "pengelola" || pengguna.role === "kasubbag";
}

const tombol = (
  jenis: JenisAksiBerkas,
  label: string,
  gaya: TombolAksi["gaya"] = "utama",
  aktif = true,
): TombolAksi => ({ jenis, label, aktif, gaya });

/**
 * Tombol aksi yang boleh dilihat `pengguna` untuk `berkas`. Siapa yang berhak
 * ditentukan tahap berkas: Tim Administrasi, PPK, PPSPM, atau Bendahara.
 * Pengelola keuangan boleh memproses SPJ miliknya sendiri. Yang tidak berhak
 * melihat keterangan, bukan tombol.
 */
export function panelAksi(pengguna: Pengguna, berkas: Berkas): PanelAksi {
  const admin = timAdministrasi(pengguna);
  const pengelola = pengguna.role === "pengelola";
  const ppk = pengelola && !!pengguna.ppk;
  const ppspm = pengelola && !!pengguna.ppspm;
  const bendahara = pengelola && !!pengguna.bendahara;
  const { status } = berkas;

  const panel: PanelAksi = {
    tombol: [],
    ubahKelengkapan: admin && status === "diperiksa",
    ubahPemeriksaan: ppk && status === "diperiksa_ppk",
    catatanPPSPM: ppspm && status === "penerbitan_spm",
    catatanPengendalian: pengguna.role === "kasubbag" || pengguna.role === "kepala",
  };
  const lihat = { ...panel, keterangan: KETERANGAN[status] };

  switch (status) {
    case "diterima":
    case "ulang":
      return admin
        ? { ...panel, tombol: [tombol("periksaKelengkapan", "Mulai periksa kelengkapan", "biasa")] }
        : lihat;
    case "diperiksa": {
      if (!admin) return lihat;
      const lengkap = kelengkapanLengkap(berkas.kelengkapan);
      const kurang = kelengkapanKurang(berkas.kelengkapan);
      return {
        ...panel,
        tombol: [
          tombol("teruskanPPK", "Lengkap, teruskan ke PPK", "utama", lengkap),
          tombol("kembalikanKelengkapan", "Kembalikan ke pelaksana", "bahaya", kurang),
        ],
        petunjuk: lengkap
          ? "Semua dokumen ada. Kebenaran isinya diperiksa PPK pada tahap berikutnya."
          : kurang
            ? "Butir yang tidak ada dikirim ke pelaksana sebagai daftar kekurangan."
            : "Cek semua butir kelengkapan terlebih dahulu.",
      };
    }
    case "dikembalikan":
      return admin
        ? {
            ...panel,
            tombol: [tombol("terimaUlang", "Terima serah ulang")],
            petunjuk:
              "Tekan saat pelaksana menyerahkan ulang berkas. Berkas lalu diperiksa lagi kelengkapannya, kemudian oleh PPK dan PPSPM.",
          }
        : lihat;
    case "diteruskan_ppk":
      return ppk ? { ...panel, tombol: [tombol("terimaPPK", "Terima dan mulai periksa")] } : lihat;
    case "diperiksa_ppk": {
      if (!ppk) return lihat;
      const sesuai = pemeriksaanSesuai(berkas.pemeriksaan);
      const perbaikan = pemeriksaanPerluPerbaikan(berkas.pemeriksaan);
      return {
        ...panel,
        tombol: [
          tombol("teruskanPPSPM", "Sesuai, teruskan ke PPSPM", "utama", sesuai),
          tombol("kembalikanPPK", "Kembalikan ke pelaksana", "bahaya", perbaikan),
        ],
        petunjuk: sesuai
          ? "Semua butir pemeriksaan sesuai."
          : perbaikan
            ? "Catatan per butir dikirim sekaligus ke pelaksana."
            : "Periksa semua butir terlebih dahulu.",
      };
    }
    case "diteruskan_ppspm":
      return ppspm ? { ...panel, tombol: [tombol("terimaPPSPM", "Terima berkas")] } : lihat;
    case "penerbitan_spm":
      return ppspm
        ? {
            ...panel,
            tombol: [
              tombol("teruskanBendahara", "SPM terbit, teruskan ke Bendahara"),
              tombol("kembalikanPPSPM", "Kembalikan ke pelaksana", "bahaya"),
            ],
            petunjuk: "Untuk mengembalikan berkas, tulis dulu catatan untuk pelaksana.",
          }
        : lihat;
    case "diteruskan_bendahara":
      return bendahara
        ? { ...panel, tombol: [tombol("terimaBendahara", "Terima dan proses pembayaran")] }
        : lihat;
    case "proses_pembayaran":
      return bendahara
        ? {
            ...panel,
            tombol: [tombol("selesai", "Nyatakan selesai")],
            petunjuk:
              "Nyatakan selesai setelah pembayaran tuntas. SPJ selesai tidak lagi tampil di halaman Lacak SPJ pelaksana.",
          }
        : lihat;
    case "selesai":
      return panel;
  }
}
