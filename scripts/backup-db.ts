/**
 * `npm run db:backup`: backup database ARUNA ke backups/aruna-YYYYMMDD-HHmmss.sql.gz
 * (waktu WIT), lalu menghapus backup yang lebih tua dari BACKUP_SIMPAN_HARI
 * hari (bawaan 30). Dijalankan sekali sehari oleh cron atau Task Scheduler;
 * lihat README bagian "Backup dan pemulihan".
 *
 * - Koneksi dari DATABASE_URL. Kata sandi diberikan ke mysqldump lewat option
 *   file sementara, tidak lewat argumen atau variabel lingkungan, jadi tidak
 *   terlihat di daftar proses dan tidak tercetak di log.
 * - --single-transaction: backup konsisten tanpa mengunci tabel (InnoDB),
 *   aplikasi tetap bisa dipakai selama backup.
 * - File ditulis dulu sebagai .partial dan baru diganti nama setelah
 *   diperiksa utuh, jadi backup yang gagal di tengah tidak pernah terlihat
 *   seperti backup yang sah.
 * - Folder backup diabaikan Git (.gitignore). Simpan salinannya juga di luar
 *   server.
 */
import "dotenv/config";
import { createWriteStream } from "node:fs";
import { chmod, mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { backupKedaluwarsa, namaFileBackup, uraiDatabaseUrl } from "./backup/koneksi";
import { backupUtuh, denganOptionFile, jalankanProgram } from "./backup/jalankan";

const FOLDER = path.resolve(process.env.BACKUP_FOLDER || "backups");
const SIMPAN_HARI = Number(process.env.BACKUP_SIMPAN_HARI || 30);

function catat(pesan: string) {
  const wit = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
  console.log(`[${wit} WIT] ${pesan}`);
}

async function main() {
  if (!Number.isInteger(SIMPAN_HARI) || SIMPAN_HARI < 1) {
    throw new Error("BACKUP_SIMPAN_HARI harus bilangan bulat minimal 1.");
  }
  const koneksi = uraiDatabaseUrl(process.env.DATABASE_URL);
  await mkdir(FOLDER, { recursive: true, mode: 0o700 });

  const tujuan = path.join(FOLDER, namaFileBackup(new Date()));
  const sementara = `${tujuan}.partial`;
  catat(`Backup database ${koneksi.database} dimulai.`);

  try {
    await denganOptionFile(koneksi, async (optionFile) => {
      const gzip = createGzip({ level: 9 });
      await Promise.all([
        jalankanProgram(
          "mysqldump",
          optionFile,
          [
            "--single-transaction",
            "--quick",
            "--routines",
            "--triggers",
            "--hex-blob",
            "--no-tablespaces",
            "--default-character-set=utf8mb4",
            // Tanpa --databases: tidak ada CREATE DATABASE/USE, jadi bisa
            // dipulihkan ke database dengan nama lain untuk dicoba dulu.
            koneksi.database,
          ],
          { keluar: gzip },
        ),
        pipeline(gzip, createWriteStream(sementara, { mode: 0o600 })),
      ]);
    });
    if (!(await backupUtuh(sementara))) {
      throw new Error("File backup tidak utuh (penanda akhir mysqldump tidak ada).");
    }
    await rename(sementara, tujuan);
    await chmod(tujuan, 0o600).catch(() => {});
  } catch (e) {
    await rm(sementara, { force: true });
    throw e;
  }

  const ukuran = (await stat(tujuan)).size;
  catat(`Backup selesai: ${path.relative(process.cwd(), tujuan)} (${(ukuran / 1024).toFixed(1)} KB).`);

  const isi = await Promise.all(
    (await readdir(FOLDER)).map(async (nama) => ({ nama, diubah: (await stat(path.join(FOLDER, nama))).mtime })),
  );
  const lama = backupKedaluwarsa(isi, new Date(), SIMPAN_HARI);
  for (const nama of lama) await rm(path.join(FOLDER, nama));
  if (lama.length > 0) catat(`${lama.length} backup lebih tua dari ${SIMPAN_HARI} hari dihapus.`);
}

main().catch((err) => {
  catat(`Backup GAGAL: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
