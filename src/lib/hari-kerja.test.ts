import { describe, expect, it } from "vitest";
import { format } from "date-fns";
import {
  isHariKerja,
  selisihHariKerja,
  tambahHariKerja,
} from "./hari-kerja";

// Tanggal dibuat dengan konstruktor lokal agar tidak bergeser karena zona waktu.
const tgl = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const str = (d: Date) => format(d, "yyyy-MM-dd");

// Daftar libur khusus test, supaya test tidak bergantung pada daftar sementara.
const LIBUR = ["2026-12-25"]; // Jumat
const TANPA_LIBUR: string[] = [];

describe("isHariKerja", () => {
  it("Senin sampai Jumat adalah hari kerja", () => {
    expect(isHariKerja(tgl(2026, 12, 7), TANPA_LIBUR)).toBe(true); // Senin
    expect(isHariKerja(tgl(2026, 12, 11), TANPA_LIBUR)).toBe(true); // Jumat
  });

  it("Sabtu dan Minggu bukan hari kerja", () => {
    expect(isHariKerja(tgl(2026, 12, 12), TANPA_LIBUR)).toBe(false); // Sabtu
    expect(isHariKerja(tgl(2026, 12, 13), TANPA_LIBUR)).toBe(false); // Minggu
  });

  it("hari libur bukan hari kerja", () => {
    expect(isHariKerja(tgl(2026, 12, 25), LIBUR)).toBe(false);
  });
});

describe("tambahHariKerja", () => {
  it("menambah hari kerja di tengah minggu", () => {
    // Senin 7 Des + 3 = Kamis 10 Des
    expect(str(tambahHariKerja(tgl(2026, 12, 7), 3, TANPA_LIBUR))).toBe("2026-12-10");
  });

  it("melewati akhir pekan", () => {
    // Jumat 11 Des + 1 = Senin 14 Des
    expect(str(tambahHariKerja(tgl(2026, 12, 11), 1, TANPA_LIBUR))).toBe("2026-12-14");
  });

  it("melewati hari libur dan akhir pekan", () => {
    // Kamis 24 Des + 1: Jumat 25 libur, Sabtu-Minggu dilewati, jadi Senin 28 Des
    expect(str(tambahHariKerja(tgl(2026, 12, 24), 1, LIBUR))).toBe("2026-12-28");
  });

  it("mulai dari akhir pekan", () => {
    // Sabtu 12 Des + 1 = Senin 14 Des
    expect(str(tambahHariKerja(tgl(2026, 12, 12), 1, TANPA_LIBUR))).toBe("2026-12-14");
  });

  it("nol hari mengembalikan tanggal yang sama", () => {
    expect(str(tambahHariKerja(tgl(2026, 12, 12), 0, TANPA_LIBUR))).toBe("2026-12-12");
  });

  it("nilai negatif mundur dan melewati akhir pekan", () => {
    // Senin 14 Des - 1 = Jumat 11 Des
    expect(str(tambahHariKerja(tgl(2026, 12, 14), -1, TANPA_LIBUR))).toBe("2026-12-11");
  });

  it("menolak bilangan pecahan", () => {
    expect(() => tambahHariKerja(tgl(2026, 12, 7), 1.5)).toThrow();
  });
});

describe("selisihHariKerja", () => {
  it("tanggal sama bernilai nol", () => {
    expect(selisihHariKerja(tgl(2026, 12, 7), tgl(2026, 12, 7), TANPA_LIBUR)).toBe(0);
  });

  it("satu minggu penuh berisi lima hari kerja", () => {
    // Senin 7 Des ke Senin 14 Des
    expect(selisihHariKerja(tgl(2026, 12, 7), tgl(2026, 12, 14), TANPA_LIBUR)).toBe(5);
  });

  it("akhir pekan tidak dihitung", () => {
    // Jumat 11 Des ke Senin 14 Des = 1
    expect(selisihHariKerja(tgl(2026, 12, 11), tgl(2026, 12, 14), TANPA_LIBUR)).toBe(1);
  });

  it("hari libur tidak dihitung", () => {
    // Kamis 24 Des ke Senin 28 Des: Jumat 25 libur, jadi hanya Senin = 1
    expect(selisihHariKerja(tgl(2026, 12, 24), tgl(2026, 12, 28), LIBUR)).toBe(1);
  });

  it("bernilai negatif bila tanggal akhir lebih awal", () => {
    expect(selisihHariKerja(tgl(2026, 12, 14), tgl(2026, 12, 7), TANPA_LIBUR)).toBe(-5);
  });

  it("merupakan kebalikan tambahHariKerja", () => {
    const awal = tgl(2026, 12, 3);
    for (const n of [-12, -5, -1, 0, 1, 4, 9, 30]) {
      expect(selisihHariKerja(awal, tambahHariKerja(awal, n, LIBUR), LIBUR)).toBe(n);
    }
  });
});
