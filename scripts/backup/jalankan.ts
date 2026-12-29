/**
 * Menjalankan mysqldump/mysql dengan kata sandi dari option file sementara.
 * Dipakai scripts/backup-db.ts dan scripts/pulihkan-db.ts.
 */
import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Writable, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { isiOptionFile, type KoneksiDb } from "./koneksi";

/**
 * Path program mysql/mysqldump. Bawaannya dicari di PATH; di Windows dengan
 * XAMPP isi MYSQL_BIN_DIR="C:/xampp/mysql/bin" di .env.
 */
export function program(nama: "mysql" | "mysqldump"): string {
  const folder = process.env.MYSQL_BIN_DIR;
  return folder ? path.join(folder, nama) : nama;
}

/**
 * Membuat option file sementara (mode 600) berisi koneksi dan kata sandi,
 * menjalankan `kerja` dengan path-nya, lalu selalu menghapusnya.
 */
export async function denganOptionFile<T>(k: KoneksiDb, kerja: (file: string) => Promise<T>): Promise<T> {
  const folder = await mkdtemp(path.join(os.tmpdir(), "aruna-db-"));
  const file = path.join(folder, "client.cnf");
  try {
    await writeFile(file, isiOptionFile(k), { mode: 0o600 });
    return await kerja(file);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/**
 * Menjalankan program dengan `--defaults-extra-file` sebagai argumen pertama
 * (syarat mysql/mysqldump). Keluaran/masukan disambungkan ke stream yang
 * diberikan. Pesan galat program (stderr) diteruskan; mysql tidak pernah
 * mencetak kata sandi.
 */
export function jalankanProgram(
  nama: "mysql" | "mysqldump",
  optionFile: string,
  argumen: string[],
  io: { masuk?: Readable; keluar?: Writable } = {},
): Promise<void> {
  return new Promise((selesai, gagal) => {
    const anak = spawn(program(nama), [`--defaults-extra-file=${optionFile}`, ...argumen], {
      stdio: [io.masuk ? "pipe" : "ignore", io.keluar ? "pipe" : "ignore", "pipe"],
      windowsHide: true,
    });
    let galat = "";
    anak.stderr?.on("data", (d: Buffer) => (galat += d.toString()));
    anak.on("error", (e) =>
      gagal(
        new Error(
          `${nama} tidak bisa dijalankan (${(e as NodeJS.ErrnoException).code ?? e.message}). ` +
            "Pastikan program klien MySQL/MariaDB terpasang, atau isi MYSQL_BIN_DIR di .env.",
        ),
      ),
    );
    if (io.masuk && anak.stdin) {
      // Bila program berhenti lebih dulu, galatnya dilaporkan lewat "close".
      anak.stdin.on("error", () => {});
      io.masuk.pipe(anak.stdin);
    }
    if (io.keluar && anak.stdout) anak.stdout.pipe(io.keluar);
    anak.on("close", (kode) => {
      if (kode === 0) selesai();
      else gagal(new Error(`${nama} gagal (kode ${kode}). ${galat.trim()}`));
    });
  });
}

/** Menjalankan perintah SQL singkat lewat `mysql -N -e` dan mengembalikan keluarannya. */
export async function kueriSingkat(optionFile: string, sql: string): Promise<string> {
  let hasil = "";
  const keluar = new Writable({
    write(potongan, _enc, lanjut) {
      hasil += potongan.toString();
      lanjut();
    },
  });
  await jalankanProgram("mysql", optionFile, ["-N", "-B", "-e", sql], { keluar });
  return hasil.trim();
}

/**
 * Memeriksa file backup: bisa diurai gzip dan diakhiri penanda
 * "-- Dump completed" dari mysqldump (backup yang terpotong tidak punya).
 */
export async function backupUtuh(file: string): Promise<boolean> {
  let ekor = "";
  try {
    await pipeline(
      createReadStream(file),
      createGunzip(),
      new Writable({
        write(potongan, _enc, lanjut) {
          ekor = (ekor + potongan.toString("latin1")).slice(-500);
          lanjut();
        },
      }),
    );
  } catch {
    return false;
  }
  return ekor.includes("-- Dump completed");
}
