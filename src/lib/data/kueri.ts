import {
  daftarPerhatian,
  infoBerkas,
  ringkasDashboard,
  type InfoBerkas,
} from "@/lib/alur/ringkasan";
import { lamaProsesPerTahap } from "@/lib/alur/tahap";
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
  /** Hanya berkas yang tertahan, sama dengan "Perlu perhatian" di dashboard. Butuh `sekarang`. */
  perhatian?: boolean;
};

/** Berkas untuk register, terbaru di atas. */
export function ambilDaftarBerkas(
  data: DataAruna,
  filter: FilterRegister = {},
  sekarang: string | Date = new Date(),
): BerkasDenganInfo[] {
  const cari = filter.cari?.trim().toLowerCase() ?? "";
  const tertahan = filter.perhatian
    ? new Set(daftarPerhatian(data.berkas, sekarang).map((p) => p.berkas.id))
    : null;
  return data.berkas
    .map((berkas) => ({ berkas, info: infoBerkas(berkas) }))
    .filter(
      ({ berkas: b, info }) =>
        (!cari ||
          [b.pelaksana, b.id, b.nomorST, b.tujuan].join(" ").toLowerCase().includes(cari)) &&
        (!filter.status || b.status === filter.status) &&
        (!filter.kegiatan || b.kegiatan === filter.kegiatan) &&
        (!filter.hanyaTerlambat || info.terlambat > 0) &&
        (!tertahan || tertahan.has(b.id)),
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

/** Blok "Lama proses per tahap" (terpisah dari ringkasan agar mudah diubah atau dilepas). */
export function ambilLamaProsesTahap(data: DataAruna) {
  return lamaProsesPerTahap(data.berkas);
}

export function ambilPengguna(data: DataAruna): Pengguna[] {
  return data.pengguna;
}

export function ambilHakAkses(data: DataAruna): HakAkses {
  return data.hakAkses;
}
