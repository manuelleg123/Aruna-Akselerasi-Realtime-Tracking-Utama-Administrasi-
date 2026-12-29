/**
 * Tipe data alur SPJ perjalanan dinas ARUNA.
 *
 * Tipe ini adalah kontrak antara tampilan dan lapisan data (`src/lib/data/`).
 * Di tahap tampilan, datanya dummy di sisi klien; saat backend siap, isi
 * lapisan data diganti ke Prisma dengan bentuk data yang sama.
 */

/**
 * Status berkas, dalam urutan alur (issue #11). "Diteruskan ke ..." berlaku
 * sampai pejabat berikutnya menekan tombol terima.
 */
export const KODE_STATUS = [
  "diterima",
  "diperiksa",
  "dikembalikan",
  "ulang",
  "diteruskan_ppk",
  "diperiksa_ppk",
  "diteruskan_ppspm",
  "penerbitan_spm",
  "diteruskan_bendahara",
  "proses_pembayaran",
  "selesai",
] as const;
export type KodeStatus = (typeof KODE_STATUS)[number];

/**
 * Asal pengembalian berkas: pemeriksaan kelengkapan oleh Tim Administrasi,
 * pemeriksaan PPK, atau PPSPM. Bendahara tidak mengembalikan berkas.
 */
export const TAHAP_KEMBALI = ["penerimaan", "ppk", "ppspm"] as const;
export type Tahap = (typeof TAHAP_KEMBALI)[number];

export const KODE_KELENGKAPAN = [
  "st",
  "spd",
  "laporan",
  "dokumentasi",
  "transportasi",
  "penginapan",
  "riil",
  "kuitansi",
] as const;
export type KodeKelengkapan = (typeof KODE_KELENGKAPAN)[number];

export const KODE_PEMERIKSAAN = [
  "ttd",
  "visum",
  "laporan",
  "dokumentasi",
  "transportasi",
  "penginapan",
  "riil",
  "kuitansi",
  "konsistensi",
] as const;
export type KodePemeriksaan = (typeof KODE_PEMERIKSAAN)[number];

/** Kelengkapan dicek Tim Administrasi setelah serah terima: ada atau tidak. Tanpa catatan. */
export type NilaiKelengkapan = "ada" | "tidak" | "na";
/** Pemeriksaan dokumen oleh PPK: benar, sah, sesuai. */
export type NilaiPemeriksaan = "sesuai" | "perbaikan" | "na";

export type Kelengkapan = Record<KodeKelengkapan, NilaiKelengkapan | null>;

export type ButirPemeriksaan = {
  nilai: NilaiPemeriksaan | null;
  /** Wajib diisi bila nilai "perbaikan". */
  catatan?: string;
  /** Catatan perbaikan dari pemeriksaan sebelumnya, setelah berkas diserahkan ulang. */
  catatanSebelumnya?: string;
};
export type Pemeriksaan = Record<KodePemeriksaan, ButirPemeriksaan>;

/** Butir yang menjadi alasan pengembalian, disalin ke riwayat. */
export type ButirKembali = {
  kode: KodeKelengkapan | KodePemeriksaan;
  catatan: string;
};

export type EntriRiwayat = {
  /** Waktu ISO 8601 dengan zona waktu. */
  waktu: string;
  jenis: KodeStatus | "catatan";
  /** Nama pengguna yang mencatat. */
  oleh: string;
  /** Hanya untuk jenis "dikembalikan". */
  tahap?: Tahap;
  /** Untuk pengembalian oleh PPSPM, berisi catatan PPSPM untuk pelaksana. */
  keterangan?: string;
  /** Hanya untuk jenis "dikembalikan". */
  butir?: ButirKembali[];
};

export type Berkas = {
  id: string;
  /** Nama pelaksana perjalanan dinas. */
  pelaksana: string;
  /** Tim pelaksana saat berkas diserahkan (tidak ikut berubah bila tim pengguna diubah). */
  tim: string;
  kegiatan: string;
  nomorST: string;
  /** Tanggal "yyyy-MM-dd". */
  mulai: string;
  /** Tanggal surat tugas berakhir, "yyyy-MM-dd". */
  selesai: string;
  tujuan: string;
  penyerah: string;
  penerima: string;
  status: KodeStatus;
  kelengkapan: Kelengkapan;
  pemeriksaan: Pemeriksaan;
  /** Urut dari yang paling lama. Entri pertama = serah terima pertama (selalu "diterima"). */
  riwayat: EntriRiwayat[];
};

/**
 * Role pengguna. Administrator bukan role, melainkan penunjukan (`Pengguna.admin`)
 * seperti PPK, PPSPM, dan Bendahara: semua pegawai tetap pelaksana perjalanan dinas.
 */
export const ROLE = ["pengelola", "kasubbag", "kepala", "pj", "pelaksana"] as const;
export type Role = (typeof ROLE)[number];
/** Role yang hak akses menunya bisa diatur admin (semua role). */
export type RoleDiatur = Role;

export const TIM = ["Distribusi", "Sosial", "Produksi", "IPDS", "Nerwilis", "Umum"] as const;
export type Tim = (typeof TIM)[number];

export type Pengguna = {
  id: string;
  /** Nama lengkap dengan gelar. */
  nama: string;
  jabatan: string;
  role: Role;
  tim?: Tim;
  /** Penunjukan sebagai PPK (hanya pengelola keuangan, hanya satu pengguna). */
  ppk?: boolean;
  /** Penunjukan sebagai PPSPM (hanya pengelola keuangan, hanya satu pengguna). */
  ppspm?: boolean;
  /** Penunjukan sebagai Bendahara (hanya pengelola keuangan, hanya satu pengguna). */
  bendahara?: boolean;
  /**
   * Penunjukan sebagai Administrator (paling banyak `BATAS_ADMIN` pengguna, role apa
   * pun). Menambah menu Administrator di atas menu role asal; role, tim, dan
   * tombol aksi berkas tidak berubah.
   */
  admin?: boolean;
};

/** Pegawai yang belum punya akun tetapi bisa menjadi pelaksana. */
export type Pegawai = { nama: string; tim: Tim };

/** Menu yang haknya diatur matriks hak akses (Panel Admin) dan tabel hak_akses_menu. */
export const MENU_DIATUR = ["dashboard", "register", "serah-terima", "lacak"] as const;
/**
 * Semua menu. `referensi` (Data Referensi) dan `admin` (Panel Admin) haknya
 * tetap di kode (`menuDiizinkan`, src/lib/alur/akses.ts), tidak lewat matriks.
 */
export type KunciMenu = (typeof MENU_DIATUR)[number] | "referensi" | "admin";

export type HakAkses = Record<RoleDiatur, KunciMenu[]>;

/** Seluruh data aplikasi di tahap tampilan. */
export type DataAruna = {
  berkas: Berkas[];
  pengguna: Pengguna[];
  pegawai: Pegawai[];
  hakAkses: HakAkses;
  /** Daftar kegiatan yang bisa dipilih di serah terima. */
  kegiatan: string[];
  /** Daftar distrik tujuan. */
  distrik: string[];
  /** Nomor urut berkas berikutnya. */
  urutBerkas: number;
  /** Nomor urut pengguna baru berikutnya. */
  urutPengguna: number;
};
