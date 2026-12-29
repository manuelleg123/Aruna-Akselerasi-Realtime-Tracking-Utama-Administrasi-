/**
 * Pemeta dari baris database ke tipe kontrak (`Berkas`, `Kalender`). Fungsi
 * murni, dipakai src/lib/data/basis-data.ts dan diuji tanpa database.
 *
 * - Nilai checklist `kosong` menjadi `null` (butir yang belum diisi).
 * - Butir checklist dan butir kembali diurutkan menurut konstanta di kode
 *   (keputusan desain nomor 8), bukan urutan baris di database.
 * - Kolom opsional yang kosong tidak ditulis, sama seperti data dummy.
 */
import { BATAS_WAKTU_BAWAAN, KODE_BATAS, type Kalender, type KodeBatas } from "@/lib/alur/kalender";
import {
  KODE_KELENGKAPAN,
  KODE_PEMERIKSAAN,
  type Berkas,
  type ButirKembali,
  type ButirPemeriksaan,
  type EntriRiwayat,
  type Kelengkapan,
  type KodeStatus,
  type Pemeriksaan,
  type Tahap,
} from "@/lib/alur/tipe";

/** Bentuk baris hasil `include` di basis-data.ts (`INCLUDE_BERKAS`). */
export type BarisBerkas = {
  nomor: string;
  nomorSt: string;
  tanggalMulai: Date;
  tanggalSelesai: Date;
  penyerah: string;
  status: KodeStatus;
  pelaksana: { nama: string };
  penerima: { nama: string };
  tim: { nama: string };
  kegiatan: { nama: string };
  tujuan: { nama: string };
  kelengkapan: { kode: string; nilai: "ada" | "tidak" | "na" | "kosong" }[];
  pemeriksaan: {
    kode: string;
    nilai: "sesuai" | "perbaikan" | "na" | "kosong";
    catatan: string | null;
    catatanSebelumnya: string | null;
  }[];
  riwayat: {
    id: number;
    jenis: KodeStatus | "catatan";
    tahapKembali: Tahap | null;
    keterangan: string | null;
    waktu: Date;
    oleh: { nama: string };
    butir: { kode: string; catatan: string }[];
  }[];
};

/** Kolom DATE dibaca sebagai UTC tengah malam; ambil bagian tanggalnya saja. */
export function keTanggalTeks(tanggal: Date): string {
  return tanggal.toISOString().slice(0, 10);
}

function urutMenurut(kode: readonly string[]) {
  return (a: { kode: string }, b: { kode: string }) => kode.indexOf(a.kode) - kode.indexOf(b.kode);
}

function keButirKembali(
  tahap: Tahap | null,
  butir: BarisBerkas["riwayat"][number]["butir"],
): ButirKembali[] {
  const urutan: readonly string[] = tahap === "penerimaan" ? KODE_KELENGKAPAN : KODE_PEMERIKSAAN;
  return [...butir]
    .sort(urutMenurut(urutan))
    .map((b) => ({ kode: b.kode as ButirKembali["kode"], catatan: b.catatan }));
}

export function keBerkas(b: BarisBerkas): Berkas {
  const kelengkapan = Object.fromEntries(
    KODE_KELENGKAPAN.map((kode) => {
      const nilai = b.kelengkapan.find((k) => k.kode === kode)?.nilai;
      return [kode, !nilai || nilai === "kosong" ? null : nilai];
    }),
  ) as Kelengkapan;

  const pemeriksaan = Object.fromEntries(
    KODE_PEMERIKSAAN.map((kode) => {
      const baris = b.pemeriksaan.find((p) => p.kode === kode);
      const butir: ButirPemeriksaan = {
        nilai: !baris || baris.nilai === "kosong" ? null : baris.nilai,
        ...(baris?.catatan != null && { catatan: baris.catatan }),
        ...(baris?.catatanSebelumnya != null && { catatanSebelumnya: baris.catatanSebelumnya }),
      };
      return [kode, butir];
    }),
  ) as Pemeriksaan;

  // Urut waktu, lalu id (entri yang dicatat pada milidetik yang sama).
  const riwayat: EntriRiwayat[] = [...b.riwayat]
    .sort((x, y) => x.waktu.getTime() - y.waktu.getTime() || x.id - y.id)
    .map((r) => ({
      waktu: r.waktu.toISOString(),
      jenis: r.jenis,
      oleh: r.oleh.nama,
      ...(r.tahapKembali && { tahap: r.tahapKembali }),
      ...(r.keterangan != null && { keterangan: r.keterangan }),
      ...(r.butir.length > 0 && { butir: keButirKembali(r.tahapKembali, r.butir) }),
    }));

  return {
    id: b.nomor,
    pelaksana: b.pelaksana.nama,
    tim: b.tim.nama,
    kegiatan: b.kegiatan.nama,
    nomorST: b.nomorSt,
    mulai: keTanggalTeks(b.tanggalMulai),
    selesai: keTanggalTeks(b.tanggalSelesai),
    tujuan: b.tujuan.nama,
    penyerah: b.penyerah,
    penerima: b.penerima.nama,
    status: b.status,
    kelengkapan,
    pemeriksaan,
    riwayat,
  };
}

/**
 * Baris tabel hari_libur dan batas_waktu menjadi `Kalender`. Batas yang tidak
 * ada di tabel memakai nilai bawaan.
 */
export function keKalender(
  hariLibur: readonly { tanggal: Date }[],
  batas: readonly { kode: KodeBatas; hariKerja: number }[],
): Kalender {
  return {
    hariLibur: hariLibur.map((h) => keTanggalTeks(h.tanggal)).sort(),
    batas: Object.fromEntries(
      KODE_BATAS.map((kode) => [
        kode,
        batas.find((b) => b.kode === kode)?.hariKerja ?? BATAS_WAKTU_BAWAAN[kode],
      ]),
    ) as Record<KodeBatas, number>,
  };
}
