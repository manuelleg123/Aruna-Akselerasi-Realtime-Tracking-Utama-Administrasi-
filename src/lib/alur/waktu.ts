import { format, parseISO } from "date-fns";
import { selisihHariKerja, tambahHariKerja } from "@/lib/hari-kerja";

/** Batas pemasukan SPJ: surat tugas berakhir + 5 hari kerja. */
export const HARI_BATAS_PEMASUKAN = 5;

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
export function batasPemasukan(selesaiST: string): string {
  return format(tambahHariKerja(keTanggal(selesaiST), HARI_BATAS_PEMASUKAN), "yyyy-MM-dd");
}

/** Hari kerja keterlambatan penyerahan. 0 = tepat waktu. */
export function hariTerlambat(selesaiST: string, diserahkan: string | Date): number {
  const selisih = selisihHariKerja(
    keTanggal(batasPemasukan(selesaiST)),
    keTanggal(tanggalWIT(diserahkan)),
  );
  return Math.max(0, selisih);
}

/** Hari kerja dari waktu `dari` sampai `sampai` (menurut tanggal WIT). */
export function hariKerjaAntara(dari: string | Date, sampai: string | Date): number {
  return selisihHariKerja(keTanggal(tanggalWIT(dari)), keTanggal(tanggalWIT(sampai)));
}
