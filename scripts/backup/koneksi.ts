/**
 * Bagian murni script backup dan pemulihan database (scripts/backup-db.ts,
 * scripts/pulihkan-db.ts), agar bisa diuji tanpa database.
 *
 * Kata sandi database tidak pernah ditaruh di argumen perintah (terlihat di
 * daftar proses) atau variabel lingkungan seperti MYSQL_PWD. Kata sandi
 * ditulis ke option file sementara yang hanya bisa dibaca pemiliknya, lalu
 * mysqldump/mysql membacanya lewat `--defaults-extra-file`.
 */

export type KoneksiDb = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

/** Mengurai DATABASE_URL `mysql://USER:PASSWORD@HOST:PORT/NAMA_DATABASE`. */
export function uraiDatabaseUrl(url: string | undefined): KoneksiDb {
  if (!url) throw new Error("DATABASE_URL belum diisi di .env.");
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    // Jangan menampilkan isi URL: ada kata sandinya.
    throw new Error("DATABASE_URL bukan URL yang sah (format: mysql://USER:PASSWORD@HOST:PORT/NAMA).");
  }
  if (u.protocol !== "mysql:" && u.protocol !== "mariadb:") {
    throw new Error("DATABASE_URL harus diawali mysql:// atau mariadb://.");
  }
  const database = decodeURIComponent(u.pathname.replace(/^\//, ""));
  if (!database) throw new Error("DATABASE_URL belum memuat nama database.");
  return {
    host: u.hostname || "localhost",
    port: u.port ? Number(u.port) : 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database,
  };
}

/** Nilai di option file MySQL: diapit tanda kutip, `\` dan `"` di-escape. */
function kutip(nilai: string): string {
  return `"${nilai.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/**
 * Isi option file untuk `--defaults-extra-file`. Bagian [client] dibaca
 * mysql dan mysqldump. Nama database tidak ditaruh di sini.
 */
export function isiOptionFile(k: KoneksiDb): string {
  return [
    "[client]",
    `host=${kutip(k.host)}`,
    `port=${k.port}`,
    `user=${kutip(k.user)}`,
    `password=${kutip(k.password)}`,
    "default-character-set=utf8mb4",
    "",
  ].join("\n");
}

/** Nama database yang aman dipakai di perintah dan SQL: huruf, angka, garis bawah. */
export function namaDatabaseSah(nama: string): boolean {
  return /^[A-Za-z0-9_]{1,64}$/.test(nama);
}

/** Awalan dan akhiran nama file backup: aruna-20261229-0130.sql.gz */
export const AWALAN_BACKUP = "aruna-";
export const AKHIRAN_BACKUP = ".sql.gz";

/** Nama file backup menurut waktu WIT, urut menurut nama = urut menurut waktu. */
export function namaFileBackup(waktu: Date): string {
  // WIT = UTC+9, tanpa musim panas.
  const wit = new Date(waktu.getTime() + 9 * 60 * 60 * 1000).toISOString();
  const tanggal = wit.slice(0, 10).replace(/-/g, "");
  const jam = wit.slice(11, 19).replace(/:/g, "");
  return `${AWALAN_BACKUP}${tanggal}-${jam}${AKHIRAN_BACKUP}`;
}

/**
 * File backup yang sudah lebih tua dari `simpanHari` hari, untuk dihapus.
 * Hanya file bernama `aruna-*.sql.gz`; file lain di folder tidak disentuh.
 * Backup terbaru selalu disisakan walaupun sudah tua.
 */
export function backupKedaluwarsa(
  file: readonly { nama: string; diubah: Date }[],
  sekarang: Date,
  simpanHari: number,
): string[] {
  const batas = sekarang.getTime() - simpanHari * 24 * 60 * 60 * 1000;
  const backup = file
    .filter((f) => f.nama.startsWith(AWALAN_BACKUP) && f.nama.endsWith(AKHIRAN_BACKUP))
    .sort((a, b) => b.diubah.getTime() - a.diubah.getTime());
  return backup.slice(1).filter((f) => f.diubah.getTime() < batas).map((f) => f.nama);
}
