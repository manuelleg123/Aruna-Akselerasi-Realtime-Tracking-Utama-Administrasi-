import { format, parseISO } from "date-fns";
import { selisihHariKerja, tambahHariKerja } from "@/lib/hari-kerja";
import { BATAS_WAKTU_BAWAAN, KALENDER_BAWAAN, type Kalender } from "./kalender";

/** Batas pemasukan SPJ bawaan: surat tugas berakhir + 5 hari kerja. Di aplikasi dari tabel batas_waktu. */
export const HARI_BATAS_PEMASUKAN = BATAS_WAKTU_BAWAAN.pemasukan;

const formatTanggalWIT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jayapura",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Tanggal kalender di WIT ("yyyy-MM-dd") untuk sebuah waktu. Semua hitungan
 * hari kerja memakai tanggal WIT agar hasilnya sama di server dan peramban
 * walaupun zona waktu mesinnya berbeda.
 */
export function tanggalWIT(waktu: string | Date): string {
  return formatTanggalWIT.format(typeof waktu === "string" ? new Date(waktu) : waktu);
}

/** "yyyy-MM-dd" → Date tengah malam waktu lokal (hanya untuk hitungan kalender). */
function keTanggal(tanggal: string): Date {
  return parseISO(tanggal);
}

/** Batas pemasukan ("yyyy-MM-dd") dari tanggal surat tugas berakhir. */
export function batasPemasukan(selesaiST: string, kalender: Kalender = KALENDER_BAWAAN): string {
  return format(
    tambahHariKerja(keTanggal(selesaiST), kalender.batas.pemasukan, kalender.hariLibur),
    "yyyy-MM-dd",
  );
}

/** Hari kerja keterlambatan penyerahan. 0 = tepat waktu. */
export function hariTerlambat(
  selesaiST: string,
  diserahkan: string | Date,
  kalender: Kalender = KALENDER_BAWAAN,
): number {
  const selisih = selisihHariKerja(
    keTanggal(batasPemasukan(selesaiST, kalender)),
    keTanggal(tanggalWIT(diserahkan)),
    kalender.hariLibur,
  );
  return Math.max(0, selisih);
}

/** Hari kerja dari waktu `dari` sampai `sampai` (menurut tanggal WIT). */
export function hariKerjaAntara(
  dari: string | Date,
  sampai: string | Date,
  kalender: Pick<Kalender, "hariLibur"> = KALENDER_BAWAAN,
): number {
  return selisihHariKerja(
    keTanggal(tanggalWIT(dari)),
    keTanggal(tanggalWIT(sampai)),
    kalender.hariLibur,
  );
}
