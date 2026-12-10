/**
 * Kerangka pengingat harian ARUNA.
 *
 * Dijalankan oleh cron sekali sehari pada hari kerja, misalnya:
 *   0 8 * * 1-5  cd /path/ke/aruna && npm run pengingat
 *
 * Saat ini hanya mencatat log bahwa script berjalan. Logika pengingat
 * (misalnya SPJ yang melewati tenggat) ditambahkan setelah skema final siap.
 */
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { format } from "date-fns";
import { isHariKerja } from "../src/lib/hari-kerja";

const FOLDER_LOG = path.join(process.cwd(), "logs");
const BERKAS_LOG = path.join(FOLDER_LOG, "pengingat.log");

async function catat(pesan: string) {
  const baris = `[${format(new Date(), "yyyy-MM-dd HH:mm:ss")}] ${pesan}`;
  console.log(baris);
  await mkdir(FOLDER_LOG, { recursive: true });
  await appendFile(BERKAS_LOG, baris + "\n", "utf8");
}

async function main() {
  const hariIni = new Date();
  await catat("Pengingat harian berjalan.");

  // Cron sudah dibatasi Senin sampai Jumat, tetapi hari libur nasional
  // hanya diketahui aplikasi, jadi dicek lagi di sini.
  if (!isHariKerja(hariIni)) {
    await catat("Hari ini bukan hari kerja, pengingat dilewati.");
    return;
  }

  // TODO: kirim pengingat setelah skema SPJ dan menu "Perlu tindakan saya" siap.
  await catat("Belum ada pengingat yang dikirim (kerangka).");
}

main().catch(async (err) => {
  console.error(err);
  process.exitCode = 1;
});
