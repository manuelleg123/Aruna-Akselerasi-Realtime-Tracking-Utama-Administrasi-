import { addDays, format, isWeekend, startOfDay } from "date-fns";

/**
 * Daftar hari libur SEMENTARA, format "yyyy-MM-dd".
 *
 * Hanya berisi libur nasional bertanggal tetap. Libur bertanggal bergerak
 * (Idulfitri, Nyepi, Waisak, dan lain-lain) serta cuti bersama belum masuk.
 * Nanti daftar ini diganti tabel hari libur di database yang dikelola admin.
 */
export const HARI_LIBUR_SEMENTARA: readonly string[] = [
  "2026-01-01", // Tahun Baru Masehi
  "2026-05-01", // Hari Buruh
  "2026-06-01", // Hari Lahir Pancasila
  "2026-08-17", // Hari Kemerdekaan
  "2026-12-25", // Hari Natal
  "2027-01-01",
  "2027-05-01",
  "2027-06-01",
  "2027-08-17",
  "2027-12-25",
];

function kunciTanggal(tanggal: Date): string {
  return format(tanggal, "yyyy-MM-dd");
}

export function isHariLibur(
  tanggal: Date,
  hariLibur: readonly string[] = HARI_LIBUR_SEMENTARA,
): boolean {
  return hariLibur.includes(kunciTanggal(tanggal));
}

/** Hari kerja = Senin sampai Jumat dan bukan hari libur. */
export function isHariKerja(
  tanggal: Date,
  hariLibur: readonly string[] = HARI_LIBUR_SEMENTARA,
): boolean {
  return !isWeekend(tanggal) && !isHariLibur(tanggal, hariLibur);
}

/**
 * Menambah `jumlah` hari kerja ke `tanggal`. Akhir pekan dan hari libur
 * dilewati. Nilai negatif mundur ke belakang. `jumlah = 0` mengembalikan
 * tanggal yang sama (awal hari), walaupun tanggal itu bukan hari kerja.
 */
export function tambahHariKerja(
  tanggal: Date,
  jumlah: number,
  hariLibur: readonly string[] = HARI_LIBUR_SEMENTARA,
): Date {
  if (!Number.isInteger(jumlah)) {
    throw new Error("Jumlah hari kerja harus bilangan bulat.");
  }
  const arah = jumlah < 0 ? -1 : 1;
  let sisa = Math.abs(jumlah);
  let hasil = startOfDay(tanggal);
  while (sisa > 0) {
    hasil = addDays(hasil, arah);
    if (isHariKerja(hasil, hariLibur)) sisa--;
  }
  return hasil;
}

/**
 * Jumlah hari kerja dari `dari` (tidak dihitung) sampai `sampai` (dihitung).
 * Negatif bila `sampai` lebih awal dari `dari`.
 *
 * Kebalikan dari `tambahHariKerja`:
 * selisihHariKerja(a, tambahHariKerja(a, n)) === n.
 */
export function selisihHariKerja(
  dari: Date,
  sampai: Date,
  hariLibur: readonly string[] = HARI_LIBUR_SEMENTARA,
): number {
  const awal = startOfDay(dari);
  const akhir = startOfDay(sampai);
  if (awal.getTime() === akhir.getTime()) return 0;

  const arah = akhir > awal ? 1 : -1;
  let hitung = 0;
  // Maju: hitung (awal, akhir]. Mundur: hitung (akhir, awal], bertanda negatif.
  let kursor = arah === 1 ? awal : akhir;
  const batas = arah === 1 ? akhir : awal;
  while (kursor < batas) {
    kursor = addDays(kursor, 1);
    if (isHariKerja(kursor, hariLibur)) hitung++;
  }
  return hitung * arah;
}
