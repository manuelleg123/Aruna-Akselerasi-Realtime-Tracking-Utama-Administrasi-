import { parseISO } from "date-fns";
import { tanggalWIT } from "@/lib/alur/waktu";
import { isHariKerja } from "@/lib/hari-kerja";

/**
 * Tanggal WIT ("yyyy-MM-dd") dari `waktu` dan apakah tanggal itu hari kerja
 * menurut `hariLibur` (dari tabel hari_libur). Hasilnya sama walaupun zona
 * waktu server bukan WIT, misalnya server UTC yang menjalankan cron pukul
 * 08.00 WIT (23.00 UTC hari sebelumnya).
 */
export function hariKerjaWIT(
  waktu: Date,
  hariLibur: readonly string[],
): { tanggal: string; hariKerja: boolean } {
  const tanggal = tanggalWIT(waktu);
  // parseISO("yyyy-MM-dd") = tengah malam waktu lokal pada tanggal kalender itu,
  // jadi akhir pekan dan hari libur dicek untuk tanggal WIT, bukan tanggal server.
  return { tanggal, hariKerja: isHariKerja(parseISO(tanggal), hariLibur) };
}
