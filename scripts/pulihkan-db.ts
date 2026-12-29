/**
 * `npm run db:pulihkan -- <file backup> [--ke NAMA_DATABASE] [--ya]`:
 * memulihkan backup dari `npm run db:backup`.
 *
 * - Tanpa --ke, dipulihkan ke database di DATABASE_URL.
 * - Database tujuan dibuat bila belum ada. Bila sudah berisi tabel, perlu
 *   --ya, karena tabel yang ada di backup akan DITIMPA.
 * - Coba pulihkan ke database lain dulu (mis. --ke aruna_pulih), periksa
 *   isinya, baru pulihkan ke database utama bila memang perlu.
 * - Kata sandi database lewat option file sementara, sama dengan backup.
 */
import "dotenv/config";
import { createReadStream } from "node:fs";
import { access } from "node:fs/promises";
import path from "node:path";
import { createGunzip } from "node:zlib";
import { namaDatabaseSah, uraiDatabaseUrl } from "./backup/koneksi";
import { backupUtuh, denganOptionFile, jalankanProgram, kueriSingkat } from "./backup/jalankan";

function argumen() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--ke");
  const iKe = args.indexOf("--ke");
  return { file, ke: iKe >= 0 ? args[iKe + 1] : undefined, ya: args.includes("--ya") };
}

async function main() {
  const { file, ke, ya } = argumen();
  if (!file) {
    throw new Error("Pakai: npm run db:pulihkan -- backups/aruna-YYYYMMDD-HHmmss.sql.gz [--ke NAMA_DATABASE] [--ya]");
  }
  const lokasi = path.resolve(file);
  await access(lokasi).catch(() => {
    throw new Error(`File ${file} tidak ditemukan.`);
  });

  const koneksi = uraiDatabaseUrl(process.env.DATABASE_URL);
  const tujuan = ke ?? koneksi.database;
  if (!namaDatabaseSah(tujuan)) {
    throw new Error("Nama database tujuan hanya boleh huruf, angka, dan garis bawah.");
  }

  console.log(`Memeriksa ${file}...`);
  if (!(await backupUtuh(lokasi))) {
    throw new Error("File backup rusak atau terpotong. Pemulihan dibatalkan, database tidak diubah.");
  }

  await denganOptionFile(koneksi, async (optionFile) => {
    const jumlahTabel = Number(
      await kueriSingkat(
        optionFile,
        `SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '${tujuan}'`,
      ),
    );
    if (jumlahTabel > 0 && !ya) {
      throw new Error(
        `Database ${tujuan} sudah berisi ${jumlahTabel} tabel dan akan DITIMPA. ` +
          "Tambahkan --ya bila memang itu tujuannya, atau pulihkan ke database lain dengan --ke.",
      );
    }
    await kueriSingkat(
      optionFile,
      `CREATE DATABASE IF NOT EXISTS \`${tujuan}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );

    console.log(`Memulihkan ke database ${tujuan}...`);
    await jalankanProgram("mysql", optionFile, [tujuan], {
      masuk: createReadStream(lokasi).pipe(createGunzip()),
    });

    const ringkas = await kueriSingkat(
      optionFile,
      `SELECT CONCAT((SELECT COUNT(*) FROM \`${tujuan}\`.pegawai), ' pegawai, ', ` +
        `(SELECT COUNT(*) FROM \`${tujuan}\`.berkas), ' berkas, ', ` +
        `(SELECT COUNT(*) FROM \`${tujuan}\`.riwayat_berkas), ' entri riwayat, ', ` +
        `(SELECT COUNT(*) FROM \`${tujuan}\`._prisma_migrations), ' migrasi')`,
    );
    console.log(`Pemulihan selesai. Isi ${tujuan}: ${ringkas}.`);
  });
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
