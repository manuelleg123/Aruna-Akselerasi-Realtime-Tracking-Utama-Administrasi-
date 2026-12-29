/**
 * Perbedaan berkas sebelum dan sesudah `jalankanAksi`, untuk disimpan ke
 * database (keputusan desain nomor 3 dan 4). Fungsi murni.
 */
import {
  KODE_KELENGKAPAN,
  KODE_PEMERIKSAAN,
  type Berkas,
  type ButirPemeriksaan,
  type EntriRiwayat,
  type KodeKelengkapan,
  type KodePemeriksaan,
  type KodeStatus,
  type NilaiKelengkapan,
} from "@/lib/alur/tipe";

export type BedaBerkas = {
  /** Status baru, atau `null` bila tidak berubah. */
  status: KodeStatus | null;
  kelengkapan: { kode: KodeKelengkapan; nilai: NilaiKelengkapan | null }[];
  pemeriksaan: { kode: KodePemeriksaan; butir: ButirPemeriksaan }[];
  /** Entri riwayat baru, urut. */
  riwayatBaru: EntriRiwayat[];
};

const samaButir = (a: ButirPemeriksaan, b: ButirPemeriksaan) =>
  a.nilai === b.nilai &&
  (a.catatan ?? null) === (b.catatan ?? null) &&
  (a.catatanSebelumnya ?? null) === (b.catatanSebelumnya ?? null);

/**
 * Melempar galat bila perubahan melanggar aturan penyimpanan: riwayat lama
 * berubah, atau status tidak sama dengan entri status terakhir.
 */
export function bedaBerkas(lama: Berkas, baru: Berkas): BedaBerkas {
  if (baru.id !== lama.id) throw new Error("Nomor berkas tidak boleh berubah.");
  if (baru.riwayat.length < lama.riwayat.length) {
    throw new Error("Riwayat hanya boleh bertambah.");
  }
  lama.riwayat.forEach((e, i) => {
    if (baru.riwayat[i] !== e && JSON.stringify(baru.riwayat[i]) !== JSON.stringify(e)) {
      throw new Error("Riwayat lama tidak boleh diubah.");
    }
  });
  const statusTerakhir = [...baru.riwayat].reverse().find((e) => e.jenis !== "catatan")?.jenis;
  if (statusTerakhir !== baru.status) {
    throw new Error("Status berkas harus sama dengan entri status terakhir.");
  }

  return {
    status: baru.status === lama.status ? null : baru.status,
    kelengkapan: KODE_KELENGKAPAN.filter((k) => baru.kelengkapan[k] !== lama.kelengkapan[k]).map(
      (kode) => ({ kode, nilai: baru.kelengkapan[kode] }),
    ),
    pemeriksaan: KODE_PEMERIKSAAN.filter(
      (k) => !samaButir(baru.pemeriksaan[k], lama.pemeriksaan[k]),
    ).map((kode) => ({ kode, butir: baru.pemeriksaan[kode] })),
    riwayatBaru: baru.riwayat.slice(lama.riwayat.length),
  };
}
