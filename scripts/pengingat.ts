/**
 * Kerangka pengingat harian ARUNA.
 *
 * Dijalankan oleh cron sekali sehari pada hari kerja, misalnya:
 *   0 8 * * 1-5  cd /path/ke/aruna && npm run pengingat
 *
 * Hari kerja ditentukan dari tanggal WIT dan tabel `hari_libur`, sama dengan
 * hitungan di aplikasi. Isi pengingat (misalnya SPJ yang melewati tenggat)
 * belum dikerjakan; pengirimannya di luar cakupan issue backend.
 */
import "dotenv/config";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { formatWaktu } from "@/lib/format";
import { hariKerjaWIT } from "@/lib/hari-kerja-wit";
import { keKalender } from "@/lib/data/pemeta";
import { prisma } from "@/lib/prisma";

const FOLDER_LOG = path.join(process.cwd(), "logs");
const BERKAS_LOG = path.join(FOLDER_LOG, "pengingat.log");

async function catat(pesan: string) {
  const baris = `[${formatWaktu(new Date().toISOString())} WIT] ${pesan}`;
  console.log(baris);
  await mkdir(FOLDER_LOG, { recursive: true });
  await appendFile(BERKAS_LOG, baris + "\n", "utf8");
}

async function main() {
  await catat("Pengingat harian berjalan.");

  const libur = await prisma.hariLibur.findMany({ select: { tanggal: true } });
  const { hariLibur } = keKalender(libur, []);
  // Cron sudah dibatasi Senin sampai Jumat, tetapi hari libur dan cuti bersama
  // hanya ada di tabel, jadi dicek lagi di sini.
  const hariIni = hariKerjaWIT(new Date(), hariLibur);
  if (!hariIni.hariKerja) {
    await catat(`${hariIni.tanggal} bukan hari kerja, pengingat dilewati.`);
    return;
  }

  // TODO: susun pengingat setelah menu "Perlu tindakan saya" ada.
  await catat(`${hariIni.tanggal} hari kerja. Belum ada pengingat yang dikirim (kerangka).`);
}

main()
  .catch(async (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
