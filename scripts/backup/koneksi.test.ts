import { describe, expect, it } from "vitest";
import {
  backupKedaluwarsa,
  isiOptionFile,
  namaDatabaseSah,
  namaFileBackup,
  uraiDatabaseUrl,
} from "./koneksi";

describe("uraiDatabaseUrl", () => {
  it("mengurai URL, termasuk kata sandi yang di-encode", () => {
    expect(uraiDatabaseUrl("mysql://aruna:p%40ss%3Aw0rd@db.lokal:3307/aruna")).toEqual({
      host: "db.lokal",
      port: 3307,
      user: "aruna",
      password: "p@ss:w0rd",
      database: "aruna",
    });
    expect(uraiDatabaseUrl("mysql://root:@localhost/aruna")).toMatchObject({ port: 3306, password: "" });
  });

  it("menolak URL yang salah tanpa menampilkan isinya", () => {
    expect(() => uraiDatabaseUrl(undefined)).toThrow(/belum diisi/);
    expect(() => uraiDatabaseUrl("rahasia-bukan-url")).toThrow(/bukan URL yang sah/);
    expect(() => uraiDatabaseUrl("postgres://u:rahasia@h/db")).toThrow(/mysql:\/\//);
    expect(() => uraiDatabaseUrl("mysql://u:rahasia@h/")).toThrow(/nama database/);
    try {
      uraiDatabaseUrl("rahasia-bukan-url");
    } catch (e) {
      expect((e as Error).message).not.toContain("rahasia");
    }
  });
});

describe("isiOptionFile", () => {
  it("kata sandi dikutip dan di-escape, nama database tidak ikut", () => {
    const isi = isiOptionFile({ host: "localhost", port: 3306, user: "aruna", password: 'a"b\\c#d', database: "aruna" });
    expect(isi).toContain('password="a\\"b\\\\c#d"');
    expect(isi.startsWith("[client]\n")).toBe(true);
    expect(isi).not.toContain("database");
  });
});

describe("namaFileBackup", () => {
  it("memakai waktu WIT dan urut menurut nama", () => {
    // 31 Des 2026 pukul 16.30 UTC = 1 Jan 2027 pukul 01.30 WIT.
    expect(namaFileBackup(new Date("2026-12-31T16:30:05Z"))).toBe("aruna-20270101-013005.sql.gz");
  });
});

describe("namaDatabaseSah", () => {
  it("hanya huruf, angka, dan garis bawah", () => {
    expect(namaDatabaseSah("aruna_pulih")).toBe(true);
    expect(namaDatabaseSah("aruna`; DROP")).toBe(false);
    expect(namaDatabaseSah("")).toBe(false);
  });
});

describe("backupKedaluwarsa", () => {
  const hari = (n: number) => new Date(Date.UTC(2027, 0, 31) - n * 86_400_000);
  const sekarang = hari(0);

  it("menghapus backup lebih tua dari batas, file lain tidak disentuh", () => {
    const file = [
      { nama: "aruna-baru.sql.gz", diubah: hari(1) },
      { nama: "aruna-batas.sql.gz", diubah: hari(30) },
      { nama: "aruna-lama.sql.gz", diubah: hari(31) },
      { nama: "aruna-gagal.sql.gz.partial", diubah: hari(40) },
      { nama: "catatan.txt", diubah: hari(90) },
    ];
    expect(backupKedaluwarsa(file, sekarang, 30)).toEqual(["aruna-lama.sql.gz"]);
  });

  it("backup terbaru selalu disisakan walaupun sudah tua", () => {
    const file = [
      { nama: "aruna-a.sql.gz", diubah: hari(100) },
      { nama: "aruna-b.sql.gz", diubah: hari(90) },
    ];
    expect(backupKedaluwarsa(file, sekarang, 30)).toEqual(["aruna-a.sql.gz"]);
  });
});
