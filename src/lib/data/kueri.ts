import { infoBerkas, ringkasDashboard, type InfoBerkas } from "@/lib/alur/ringkasan";
import type { Berkas, DataAruna, HakAkses, KodeStatus, Pengguna } from "@/lib/alur/tipe";

/*
 * Lapisan baca data. Semua halaman membaca lewat fungsi-fungsi ini.
 * Di tahap tampilan, sumbernya data dummy di memori (`DataAruna`).
 * Saat backend siap, isi fungsi ini diganti ke Prisma dengan bentuk hasil yang sama.
 */

export type BerkasDenganInfo = { berkas: Berkas; info: InfoBerkas };

export type FilterRegister = {
  cari?: string;
  status?: KodeStatus | "";
  kegiatan?: string;
  hanyaTerlambat?: boolean;
};

/** Berkas untuk register, terbaru di atas. */
export function ambilDaftarBerkas(data: DataAruna, filter: FilterRegister = {}): BerkasDenganInfo[] {
  const cari = filter.cari?.trim().toLowerCase() ?? "";
  return data.berkas
    .map((berkas) => ({ berkas, info: infoBerkas(berkas) }))
    .filter(
      ({ berkas: b, info }) =>
        (!cari ||
          [b.pelaksana, b.id, b.nomorST, b.tujuan].join(" ").toLowerCase().includes(cari)) &&
        (!filter.status || b.status === filter.status) &&
        (!filter.kegiatan || b.kegiatan === filter.kegiatan) &&
        (!filter.hanyaTerlambat || info.terlambat > 0),
    )
    .reverse();
}

export function ambilDetailBerkas(data: DataAruna, id: string): BerkasDenganInfo | null {
  const berkas = data.berkas.find((b) => b.id === id);
  return berkas ? { berkas, info: infoBerkas(berkas) } : null;
}

export function ambilDataDashboard(data: DataAruna, sekarang: string) {
  return ringkasDashboard(data.berkas, sekarang);
}

export function ambilPengguna(data: DataAruna): Pengguna[] {
  return data.pengguna;
}

export function ambilHakAkses(data: DataAruna): HakAkses {
  return data.hakAkses;
}
