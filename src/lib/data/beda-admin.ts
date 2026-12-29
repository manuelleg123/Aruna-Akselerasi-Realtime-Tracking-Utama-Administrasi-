/**
 * Perbedaan data Panel Admin sebelum dan sesudah `jalankanAksi`, untuk
 * disimpan ke database. Fungsi murni.
 */
import { JABATAN, type Jabatan } from "@/lib/alur/akses";
import {
  MENU_DIATUR,
  ROLE,
  type DataAruna,
  type HakAkses,
  type Pengguna,
  type Role,
  type Tim,
} from "@/lib/alur/tipe";

export type BedaAdmin = {
  /** Pengguna lama yang berubah (hanya kolom yang berubah). */
  pegawai: { id: string; role?: Role; tim?: Tim | null; admin?: boolean }[];
  /** Jabatan yang pemegangnya berubah; `null` = dikosongkan. */
  penunjukan: { jabatan: Jabatan; id: string | null }[];
  /** Pengguna baru (tambah pengguna). */
  penggunaBaru: Pengguna[];
  hakAkses: {
    tambah: { role: Role; menu: (typeof MENU_DIATUR)[number] }[];
    hapus: { role: Role; menu: (typeof MENU_DIATUR)[number] }[];
  };
};

const pemegang = (daftar: readonly Pengguna[], j: Jabatan) => daftar.find((u) => u[j])?.id ?? null;

function bedaHak(lama: HakAkses, baru: HakAkses): BedaAdmin["hakAkses"] {
  const tambah: BedaAdmin["hakAkses"]["tambah"] = [];
  const hapus: BedaAdmin["hakAkses"]["hapus"] = [];
  for (const role of ROLE) {
    for (const menu of MENU_DIATUR) {
      const sebelum = lama[role].includes(menu);
      const sesudah = baru[role].includes(menu);
      if (!sebelum && sesudah) tambah.push({ role, menu });
      if (sebelum && !sesudah) hapus.push({ role, menu });
    }
  }
  return { tambah, hapus };
}

/** Melempar galat bila perubahan tidak bisa disimpan (pengguna hilang, nama atau jabatan berubah). */
export function bedaAdmin(lama: DataAruna, baru: DataAruna): BedaAdmin {
  const sesudah = new Map(baru.pengguna.map((u) => [u.id, u]));
  const pegawai: BedaAdmin["pegawai"] = [];
  for (const u of lama.pengguna) {
    const b = sesudah.get(u.id);
    if (!b) throw new Error("Pengguna tidak boleh dihapus, cukup dinonaktifkan.");
    if (b.nama !== u.nama || b.jabatan !== u.jabatan) {
      throw new Error("Nama dan jabatan tidak diubah lewat aksi ini.");
    }
    const ubah: BedaAdmin["pegawai"][number] = { id: u.id };
    if (b.role !== u.role) ubah.role = b.role;
    if ((b.tim ?? null) !== (u.tim ?? null)) ubah.tim = b.tim ?? null;
    if (!!b.admin !== !!u.admin) ubah.admin = !!b.admin;
    if (Object.keys(ubah).length > 1) pegawai.push(ubah);
  }
  const lamaId = new Set(lama.pengguna.map((u) => u.id));
  const penggunaBaru = baru.pengguna.filter((u) => !lamaId.has(u.id));

  return {
    pegawai,
    penunjukan: JABATAN.filter((j) => pemegang(lama.pengguna, j) !== pemegang(baru.pengguna, j)).map(
      (jabatan) => ({ jabatan, id: pemegang(baru.pengguna, jabatan) }),
    ),
    penggunaBaru,
    hakAkses: bedaHak(lama.hakAkses, baru.hakAkses),
  };
}
