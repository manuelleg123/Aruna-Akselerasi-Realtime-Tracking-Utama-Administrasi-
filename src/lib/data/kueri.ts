import {
  daftarPerhatian,
  infoBerkas,
  ringkasDashboard,
  type InfoBerkas,
} from "@/lib/alur/ringkasan";
import { KALENDER_BAWAAN, type Kalender } from "@/lib/alur/kalender";
import { lamaProsesPerTahap } from "@/lib/alur/tahap";
import type { Berkas, DataAruna, HakAkses, KodeStatus, Pengguna } from "@/lib/alur/tipe";

/*
 * Hitungan baca atas data yang SUDAH dimuat: saringan Daftar Pengajuan Berkas
 * (berjalan di peramban), detail, dan ringkasan dashboard (berjalan di server).
 * Fungsi murni tanpa database. Data dari database dibaca di
 * src/lib/data/basis-data.ts, yang juga membatasi berkas yang boleh dilihat.
 * Hari libur dan batas waktu masuk lewat `kalender` (dari tabel).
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
  kalender: Kalender = KALENDER_BAWAAN,
): BerkasDenganInfo[] {
  const cari = filter.cari?.trim().toLowerCase() ?? "";
  const tertahan = filter.perhatian
    ? new Set(daftarPerhatian(data.berkas, sekarang, kalender).map((p) => p.berkas.id))
    : null;
  return data.berkas
    .map((berkas) => ({ berkas, info: infoBerkas(berkas, kalender) }))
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

export function ambilDetailBerkas(
  data: Pick<DataAruna, "berkas">,
  id: string,
  kalender: Kalender = KALENDER_BAWAAN,
): BerkasDenganInfo | null {
  const berkas = data.berkas.find((b) => b.id === id);
  return berkas ? { berkas, info: infoBerkas(berkas, kalender) } : null;
}

export function ambilDataDashboard(
  data: Pick<DataAruna, "berkas">,
  sekarang: string,
  kalender: Kalender = KALENDER_BAWAAN,
) {
  return ringkasDashboard(data.berkas, sekarang, kalender);
}

/** Blok "Lama proses per tahap" (terpisah dari ringkasan agar mudah diubah atau dilepas). */
export function ambilLamaProsesTahap(
  data: Pick<DataAruna, "berkas">,
  kalender: Kalender = KALENDER_BAWAAN,
) {
  return lamaProsesPerTahap(data.berkas, kalender);
}

export function ambilPengguna(data: DataAruna): Pengguna[] {
  return data.pengguna;
}

export function ambilHakAkses(data: DataAruna): HakAkses {
  return data.hakAkses;
}
