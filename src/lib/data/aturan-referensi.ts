/**
 * Aturan Data Referensi (kegiatan dan distrik tujuan). Fungsi murni, dipakai
 * server action (src/lib/data/aksi-referensi-server.ts), form di peramban, dan
 * test. Data referensi tidak pernah dihapus (keputusan desain nomor 10): yang
 * tidak dipakai lagi dinonaktifkan, sehingga berkas lama tetap utuh.
 */
import { bolehKelolaReferensi } from "@/lib/alur/akses";
import type { Pengguna } from "@/lib/alur/tipe";
import {
  PANJANG_NAMA_REFERENSI,
  type AksiReferensi,
  type JenisReferensi,
} from "@/lib/validasi/aksi-referensi";

/** Satu baris kegiatan atau distrik tujuan. */
export type BarisReferensi = {
  id: string;
  nama: string;
  aktif: boolean;
  /** Jumlah berkas yang memakai data ini. */
  jumlahBerkas: number;
};

export const LABEL_REFERENSI: Record<JenisReferensi, { tunggal: string; judul: string }> = {
  kegiatan: { tunggal: "kegiatan", judul: "Kegiatan" },
  tujuan: { tunggal: "distrik tujuan", judul: "Distrik Tujuan" },
};

const awalKapital = (teks: string) => teks.charAt(0).toUpperCase() + teks.slice(1);

/** Nama dirapikan: spasi di awal dan akhir dibuang, spasi berlebih di tengah jadi satu. */
export function rapikanNama(nama: string): string {
  return nama.replace(/\s+/g, " ").trim();
}

/** Kunci pembanding nama: tanpa membedakan huruf besar kecil dan spasi berlebih. */
export function kunciNama(nama: string): string {
  return rapikanNama(nama).toLocaleLowerCase("id");
}

/** Pesan bila nama (sudah dirapikan) tidak sah, atau `null`. */
export function tolakNama(
  jenis: JenisReferensi,
  nama: string,
  daftar: readonly Pick<BarisReferensi, "id" | "nama" | "aktif">[],
  kecuali?: string,
): string | null {
  const label = LABEL_REFERENSI[jenis].tunggal;
  if (!nama) return `Nama ${label} wajib diisi.`;
  if (nama.length > PANJANG_NAMA_REFERENSI) {
    return `Nama ${label} paling banyak ${PANJANG_NAMA_REFERENSI} karakter.`;
  }
  const kembar = daftar.find((d) => d.id !== kecuali && kunciNama(d.nama) === kunciNama(nama));
  if (kembar) {
    return kembar.aktif
      ? `${awalKapital(label)} "${kembar.nama}" sudah ada.`
      : `${awalKapital(label)} "${kembar.nama}" sudah ada tetapi nonaktif. Aktifkan kembali data itu bila ingin memakainya lagi.`;
  }
  return null;
}

/**
 * Pesan penolakan aksi Data Referensi, atau `null` bila boleh. `daftar` berisi
 * semua baris jenis itu (aktif dan nonaktif), dibaca ulang di dalam transaksi.
 */
export function tolakAksiReferensi(
  aksi: AksiReferensi,
  oleh: Pick<Pengguna, "role" | "admin">,
  daftar: readonly Pick<BarisReferensi, "id" | "nama" | "aktif">[],
): string | null {
  if (!bolehKelolaReferensi(oleh)) {
    return "Data Referensi hanya bisa diubah Kasubbag Umum dan Administrator.";
  }
  const label = LABEL_REFERENSI[aksi.jenis].tunggal;
  if (aksi.aksi === "tambah") return tolakNama(aksi.jenis, rapikanNama(aksi.nama), daftar);

  const sasaran = daftar.find((d) => d.id === aksi.id);
  if (!sasaran) return `Data ${label} tidak ditemukan. Muat ulang halaman lalu coba lagi.`;
  switch (aksi.aksi) {
    case "gantiNama": {
      const nama = rapikanNama(aksi.nama);
      if (nama === sasaran.nama) return "Nama tidak berubah.";
      return tolakNama(aksi.jenis, nama, daftar, sasaran.id);
    }
    case "nonaktifkan":
      return sasaran.aktif ? null : `"${sasaran.nama}" sudah nonaktif.`;
    case "aktifkan":
      return sasaran.aktif ? `"${sasaran.nama}" sudah aktif.` : null;
  }
}

/**
 * Pemeriksaan kegiatan atau distrik tujuan pada serah terima baru. `baris`
 * hasil pencarian nama di database (`null` bila tidak ada). Data nonaktif
 * tidak bisa dipilih lagi, walaupun peramban masih menampilkannya.
 */
export function tolakPilihanSerahTerima(
  jenis: JenisReferensi,
  nama: string,
  baris: { aktif: boolean } | null,
): string | null {
  const label = LABEL_REFERENSI[jenis].tunggal;
  if (!baris) return `${awalKapital(label)} "${nama}" tidak ditemukan. Muat ulang halaman lalu pilih lagi.`;
  if (!baris.aktif) {
    return `${awalKapital(label)} "${nama}" sudah dinonaktifkan dan tidak bisa dipakai untuk serah terima baru. Pilih ${label} lain.`;
  }
  return null;
}
