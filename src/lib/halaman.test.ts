import { describe, expect, it } from "vitest";
import { nomorHalaman, teksRentang } from "./halaman";

describe("penomoran halaman", () => {
  it("semua nomor tampil bila halamannya sedikit", () => {
    expect(nomorHalaman(1, 1)).toEqual([1]);
    expect(nomorHalaman(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("nomor di tengah disingkat bila halamannya banyak", () => {
    expect(nomorHalaman(5, 12)).toEqual([1, "…", 4, 5, 6, "…", 12]);
    expect(nomorHalaman(1, 12)).toEqual([1, 2, 3, 4, 5, "…", 12]);
    expect(nomorHalaman(12, 12)).toEqual([1, "…", 8, 9, 10, 11, 12]);
    expect(nomorHalaman(3, 12)).toEqual([1, 2, 3, 4, 5, "…", 12]);
    expect(nomorHalaman(10, 12)).toEqual([1, "…", 8, 9, 10, 11, 12]);
  });

  it("teks rentang di bawah tabel", () => {
    expect(teksRentang(1, 10, 21)).toBe("Menampilkan 1 sampai 10 dari 21 berkas");
    expect(teksRentang(3, 10, 21)).toBe("Menampilkan 21 sampai 21 dari 21 berkas");
    expect(teksRentang(1, 10, 0)).toBe("Tidak ada berkas yang cocok.");
  });
});
