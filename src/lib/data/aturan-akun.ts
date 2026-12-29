/**
 * Aturan aksi akun di Panel Admin yang tidak ada di `jalankanAksi`: reset kata
 * sandi, menonaktifkan, dan mengaktifkan lagi pegawai. Fungsi murni.
 */
import { JABATAN, LABEL_ADMIN, LABEL_JABATAN } from "@/lib/alur/akses";
import { namaPendek } from "@/lib/alur/status";
import type { Pengguna } from "@/lib/alur/tipe";

export type JenisAksiAkun = "resetSandi" | "nonaktifkan" | "aktifkan";

export type SasaranAkun = Pengguna & { aktif: boolean };

/**
 * `null` bila boleh, atau pesan penolakan.
 * - Hanya Administrator.
 * - Tidak untuk akun sendiri (reset sendiri lewat ganti kata sandi; admin
 *   tidak bisa menonaktifkan dirinya).
 * - Pejabat dan Administrator harus dilepas penunjukannya dulu sebelum dinonaktifkan.
 * - Reset kata sandi hanya untuk pegawai aktif.
 * - Mengaktifkan Pimpinan ditolak bila sudah ada Pimpinan aktif lain.
 */
export function tolakAksiAkun(
  jenis: JenisAksiAkun,
  oleh: Pengguna,
  sasaran: SasaranAkun | undefined,
  penggunaAktif: readonly Pengguna[],
): string | null {
  if (!oleh.admin) return `Hanya ${LABEL_ADMIN} yang bisa mengelola akun.`;
  if (!sasaran) return "Pengguna tidak ditemukan.";
  const nama = namaPendek(sasaran.nama);

  switch (jenis) {
    case "resetSandi":
      if (sasaran.id === oleh.id) {
        return "Untuk akun Anda sendiri, pakai Ganti kata sandi di menu profil.";
      }
      if (!sasaran.aktif) return `${nama} nonaktif. Aktifkan dulu sebelum mereset kata sandinya.`;
      return null;
    case "nonaktifkan": {
      if (sasaran.id === oleh.id) return "Anda tidak bisa menonaktifkan akun Anda sendiri.";
      if (!sasaran.aktif) return `${nama} sudah nonaktif.`;
      const jabatan = [
        ...JABATAN.filter((j) => sasaran[j]).map((j) => LABEL_JABATAN[j]),
        ...(sasaran.admin ? [LABEL_ADMIN] : []),
      ];
      if (jabatan.length > 0) {
        return `${nama} masih ditunjuk sebagai ${jabatan.join(" dan ")}. Lepas penunjukannya dulu sebelum menonaktifkan.`;
      }
      return null;
    }
    case "aktifkan": {
      if (sasaran.aktif) return `${nama} sudah aktif.`;
      const pimpinan =
        sasaran.role === "kepala" && penggunaAktif.find((u) => u.role === "kepala" && u.id !== sasaran.id);
      if (pimpinan) {
        return `Role Pimpinan hanya untuk satu pengguna. Pimpinan saat ini: ${pimpinan.nama}. Ubah dulu role salah satunya.`;
      }
      return null;
    }
  }
}
