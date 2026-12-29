/**
 * Membaca dan memeriksa file CSV data awal (prisma/seed-data/) sebelum
 * apa pun ditulis ke database. Fungsi murni agar bisa diuji tanpa database.
 *
 * Semua kesalahan dikumpulkan lalu dilempar sekaligus sebagai `GalatDataAwal`,
 * supaya file data bisa diperbaiki dalam satu kali jalan.
 */
import { BATAS_ADMIN, JABATAN, type Jabatan } from "@/lib/alur/akses";
import { ROLE, type Role } from "@/lib/alur/tipe";
import { usernameSah } from "@/lib/username";
import { csvKeObjek } from "./csv";

export const FILE_DATA_AWAL = [
  "tim.csv",
  "kegiatan.csv",
  "tujuan.csv",
  "pegawai.csv",
  "hari_libur.csv",
  "batas_waktu.csv",
  "hak_akses_menu.csv",
] as const;
export type FileDataAwal = (typeof FILE_DATA_AWAL)[number];

/** Sama dengan enum di prisma/schema.prisma. */
export const MENU_DB = ["dashboard", "register", "serah_terima", "lacak"] as const;
export type MenuDb = (typeof MENU_DB)[number];
export const JENIS_LIBUR = ["nasional", "cuti_bersama", "daerah"] as const;
export type JenisLibur = (typeof JENIS_LIBUR)[number];
export const KODE_BATAS = ["pemasukan", "admin", "ppk", "ppspm", "bendahara", "pelaksana"] as const;
export type KodeBatas = (typeof KODE_BATAS)[number];

export type Referensi = { nama: string; aktif: boolean };

export type PegawaiAwal = {
  nama: string;
  /** Kosong = pegawai tanpa akun. */
  username: string | null;
  email: string | null;
  jabatan: string | null;
  tim: string | null;
  role: Role;
  penunjukan: Jabatan | null;
  admin: boolean;
  aktif: boolean;
};

export type DataAwal = {
  tim: Referensi[];
  kegiatan: Referensi[];
  tujuan: Referensi[];
  pegawai: PegawaiAwal[];
  hariLibur: { tanggal: string; keterangan: string; jenis: JenisLibur }[];
  batasWaktu: { kode: KodeBatas; hariKerja: number }[];
  hakAkses: { role: Role; menu: MenuDb }[];
};

export class GalatDataAwal extends Error {
  constructor(readonly daftar: string[]) {
    super(`Data awal tidak valid:\n${daftar.map((g) => `  - ${g}`).join("\n")}`);
    this.name = "GalatDataAwal";
  }
}

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

function termasuk<T extends string>(daftar: readonly T[], nilai: string): nilai is T {
  return (daftar as readonly string[]).includes(nilai);
}

/** Tanggal "yyyy-MM-dd" yang benar-benar ada di kalender. */
export function tanggalSah(nilai: string): boolean {
  if (!POLA_TANGGAL.test(nilai)) return false;
  const d = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === nilai;
}

export function uraiDataAwal(teks: Record<FileDataAwal, string>): DataAwal {
  const galat: string[] = [];
  const lokasi = (file: string, baris: number) => `${file} baris ${baris}`;

  function boolean(nilai: string, tempat: string, kolom: string): boolean {
    const v = nilai.toLowerCase();
    if (v === "true") return true;
    if (v === "false") return false;
    galat.push(`${tempat}: ${kolom} harus true atau false, bukan "${nilai}".`);
    return false;
  }

  function baca<K extends string>(file: FileDataAwal, kolom: readonly K[]) {
    try {
      return csvKeObjek(teks[file], kolom, file);
    } catch (e) {
      galat.push((e as Error).message);
      return [];
    }
  }

  function unik(file: string, nilai: { baris: number; kunci: string }[], kolom: string) {
    const terlihat = new Map<string, number>();
    for (const { baris, kunci } of nilai) {
      const k = kunci.toLowerCase();
      const awal = terlihat.get(k);
      if (awal !== undefined) {
        galat.push(`${lokasi(file, baris)}: ${kolom} "${kunci}" sudah ada di baris ${awal}.`);
      } else {
        terlihat.set(k, baris);
      }
    }
  }

  function referensi(file: "tim.csv" | "kegiatan.csv" | "tujuan.csv"): Referensi[] {
    const baris = baca(file, ["nama", "aktif"] as const);
    const hasil = baris.map(({ baris: b, data }) => {
      if (!data.nama) galat.push(`${lokasi(file, b)}: nama kosong.`);
      return { nama: data.nama, aktif: boolean(data.aktif, lokasi(file, b), "aktif") };
    });
    unik(file, baris.map((r) => ({ baris: r.baris, kunci: r.data.nama })), "nama");
    return hasil;
  }

  const tim = referensi("tim.csv");
  const kegiatan = referensi("kegiatan.csv");
  const tujuan = referensi("tujuan.csv");
  const namaTim = new Set(tim.map((t) => t.nama));

  // Pegawai
  const fp = "pegawai.csv";
  const barisPegawai = baca(fp, [
    "nama",
    "username",
    "email",
    "jabatan",
    "tim",
    "role",
    "penunjukan",
    "admin",
    "aktif",
  ] as const);
  const pegawai: PegawaiAwal[] = barisPegawai.map(({ baris, data }) => {
    const di = lokasi(fp, baris);
    if (!data.nama) galat.push(`${di}: nama kosong.`);
    const username = data.username || null;
    const email = data.email || null;
    if (username && !usernameSah(username)) {
      galat.push(
        `${di}: username "${username}" tidak sah (3-30 karakter: huruf, angka, titik, garis bawah, tanda hubung).`,
      );
    }
    if (username && !email) galat.push(`${di}: pegawai dengan username wajib punya email.`);
    if (email && !POLA_EMAIL.test(email)) galat.push(`${di}: email "${email}" tidak sah.`);
    if (!username && email) galat.push(`${di}: email diisi tetapi username kosong.`);

    let role: Role = "pelaksana";
    if (termasuk(ROLE, data.role)) role = data.role;
    else galat.push(`${di}: role "${data.role}" tidak dikenal (pilihan: ${ROLE.join(", ")}).`);

    const timPegawai = data.tim || null;
    if (timPegawai && !namaTim.has(timPegawai)) {
      galat.push(`${di}: tim "${timPegawai}" tidak ada di tim.csv.`);
    }
    if (!timPegawai && (role === "pelaksana" || role === "pj")) {
      galat.push(`${di}: role ${role} wajib punya tim.`);
    }

    let penunjukan: Jabatan | null = null;
    if (data.penunjukan) {
      if (termasuk(JABATAN, data.penunjukan)) penunjukan = data.penunjukan;
      else {
        galat.push(
          `${di}: penunjukan "${data.penunjukan}" tidak dikenal (pilihan: ${JABATAN.join(", ")}).`,
        );
      }
      if (role !== "pengelola") {
        galat.push(`${di}: penunjukan ${data.penunjukan} hanya untuk role pengelola.`);
      }
    }

    return {
      nama: data.nama,
      username: username?.toLowerCase() ?? null,
      email: email?.toLowerCase() ?? null,
      jabatan: data.jabatan || null,
      tim: timPegawai,
      role,
      penunjukan,
      admin: boolean(data.admin, di, "admin"),
      aktif: boolean(data.aktif, di, "aktif"),
    };
  });
  unik(fp, barisPegawai.map((r) => ({ baris: r.baris, kunci: r.data.nama })), "nama");
  unik(
    fp,
    barisPegawai.filter((r) => r.data.username).map((r) => ({ baris: r.baris, kunci: r.data.username })),
    "username",
  );
  unik(
    fp,
    barisPegawai.filter((r) => r.data.email).map((r) => ({ baris: r.baris, kunci: r.data.email })),
    "email",
  );
  unik(
    fp,
    barisPegawai
      .filter((r) => r.data.penunjukan)
      .map((r) => ({ baris: r.baris, kunci: r.data.penunjukan })),
    "penunjukan",
  );

  pegawai.forEach((p, i) => {
    const di = lokasi(fp, barisPegawai[i].baris);
    if (!p.aktif && (p.admin || p.penunjukan)) {
      galat.push(`${di}: pegawai nonaktif tidak boleh menjadi Administrator atau pejabat.`);
    }
    if (p.admin && !p.username) galat.push(`${di}: Administrator wajib punya username.`);
  });

  const jumlahAdmin = pegawai.filter((p) => p.admin && p.aktif).length;
  if (barisPegawai.length > 0 && jumlahAdmin === 0) {
    galat.push(
      `${fp}: tidak ada Administrator. Isi kolom admin = true untuk minimal satu pegawai aktif yang punya username.`,
    );
  }
  if (jumlahAdmin > BATAS_ADMIN) {
    galat.push(`${fp}: ada ${jumlahAdmin} Administrator, paling banyak ${BATAS_ADMIN}.`);
  }
  if (pegawai.filter((p) => p.role === "kepala" && p.aktif).length > 1) {
    galat.push(`${fp}: role kepala (Pimpinan) hanya boleh satu pegawai aktif.`);
  }

  // Hari libur
  const fl = "hari_libur.csv";
  const barisLibur = baca(fl, ["tanggal", "keterangan", "jenis"] as const);
  const hariLibur = barisLibur.map(({ baris, data }) => {
    const di = lokasi(fl, baris);
    if (!tanggalSah(data.tanggal)) galat.push(`${di}: tanggal "${data.tanggal}" bukan yyyy-MM-dd yang sah.`);
    if (!data.keterangan) galat.push(`${di}: keterangan kosong.`);
    let jenis: JenisLibur = "nasional";
    if (termasuk(JENIS_LIBUR, data.jenis)) jenis = data.jenis;
    else galat.push(`${di}: jenis "${data.jenis}" tidak dikenal (pilihan: ${JENIS_LIBUR.join(", ")}).`);
    return { tanggal: data.tanggal, keterangan: data.keterangan, jenis };
  });
  unik(fl, barisLibur.map((r) => ({ baris: r.baris, kunci: r.data.tanggal })), "tanggal");

  // Batas waktu
  const fb = "batas_waktu.csv";
  const barisBatas = baca(fb, ["kode", "hari_kerja"] as const);
  const batasWaktu = barisBatas.flatMap(({ baris, data }) => {
    const di = lokasi(fb, baris);
    const hari = Number(data.hari_kerja);
    if (!/^\d+$/.test(data.hari_kerja) || hari < 1) {
      galat.push(`${di}: hari_kerja harus bilangan bulat minimal 1, bukan "${data.hari_kerja}".`);
    }
    if (!termasuk(KODE_BATAS, data.kode)) {
      galat.push(`${di}: kode "${data.kode}" tidak dikenal (pilihan: ${KODE_BATAS.join(", ")}).`);
      return [];
    }
    return [{ kode: data.kode, hariKerja: hari }];
  });
  unik(fb, barisBatas.map((r) => ({ baris: r.baris, kunci: r.data.kode })), "kode");
  const kodeHilang = KODE_BATAS.filter((k) => !batasWaktu.some((b) => b.kode === k));
  if (barisBatas.length > 0 && kodeHilang.length > 0) {
    galat.push(`${fb}: batas ${kodeHilang.join(", ")} belum diisi.`);
  }

  // Hak akses menu
  const fh = "hak_akses_menu.csv";
  const barisHak = baca(fh, ["role", "menu"] as const);
  const hakAkses = barisHak.flatMap(({ baris, data }) => {
    const di = lokasi(fh, baris);
    const roleSah = termasuk(ROLE, data.role);
    const menuSah = termasuk(MENU_DB, data.menu);
    if (!roleSah) galat.push(`${di}: role "${data.role}" tidak dikenal.`);
    if (!menuSah) galat.push(`${di}: menu "${data.menu}" tidak dikenal (pilihan: ${MENU_DB.join(", ")}).`);
    return roleSah && menuSah ? [{ role: data.role as Role, menu: data.menu as MenuDb }] : [];
  });
  unik(fh, barisHak.map((r) => ({ baris: r.baris, kunci: `${r.data.role}/${r.data.menu}` })), "baris");

  if (galat.length > 0) throw new GalatDataAwal(galat);
  return { tim, kegiatan, tujuan, pegawai, hariLibur, batasWaktu, hakAkses };
}

/** Baris pegawai di database setelah seed, cukup untuk memeriksa batas. */
export type PegawaiHasilSeed = { nama: string; role: Role; admin: boolean; aktif: boolean };

/**
 * Memeriksa isi tabel pegawai SETELAH seed menulis, sebelum transaksi
 * di-commit. CSV bisa sah sendiri tetapi melanggar batas bila digabung dengan
 * data yang disimpan dari Panel Admin (mis. Administrator ketiga). Daftar
 * kosong berarti aman.
 */
export function periksaHasilSeed(pegawai: readonly PegawaiHasilSeed[]): string[] {
  const galat: string[] = [];
  const admin = pegawai.filter((p) => p.admin && p.aktif);
  if (admin.length === 0) galat.push("tidak ada Administrator aktif.");
  if (admin.length > BATAS_ADMIN) {
    galat.push(
      `akan ada ${admin.length} Administrator (${admin.map((p) => p.nama).join(", ")}), paling banyak ${BATAS_ADMIN}.`,
    );
  }
  const kepala = pegawai.filter((p) => p.role === "kepala" && p.aktif);
  if (kepala.length > 1) {
    galat.push(
      `akan ada ${kepala.length} Pimpinan aktif (${kepala.map((p) => p.nama).join(", ")}), hanya boleh satu.`,
    );
  }
  return galat;
}
