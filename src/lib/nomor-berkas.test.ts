import { describe, expect, it } from "vitest";
import { formatNomorBerkas, nomorTerakhirPerTahun, uraiNomorBerkas } from "./nomor-berkas";

describe("nomor berkas", () => {
  it("format dengan tahun dua digit dan urutan tiga digit", () => {
    expect(formatNomorBerkas(2026, 1)).toBe("SPJ-26-001");
    expect(formatNomorBerkas(2027, 42)).toBe("SPJ-27-042");
    expect(formatNomorBerkas(2026, 1000)).toBe("SPJ-26-1000");
  });

  it("menolak tahun dan urutan yang tidak sah", () => {
    expect(() => formatNomorBerkas(2026, 0)).toThrow();
    expect(() => formatNomorBerkas(2026, 1.5)).toThrow();
    expect(() => formatNomorBerkas(1999, 1)).toThrow();
  });

  it("mengurai kembali hasil format", () => {
    expect(uraiNomorBerkas("SPJ-26-020")).toEqual({ tahun: 2026, urut: 20 });
    expect(uraiNomorBerkas(formatNomorBerkas(2027, 1000))).toEqual({ tahun: 2027, urut: 1000 });
  });

  it("menolak nomor yang tidak sah", () => {
    for (const n of ["SPJ-26-01", "SPJ-26-000", "spj-26-001", "SPJ-2026-001", "X"]) {
      expect(uraiNomorBerkas(n)).toBeNull();
    }
  });

  it("nomor terakhir dihitung per tahun", () => {
    const hasil = nomorTerakhirPerTahun(["SPJ-26-003", "SPJ-26-011", "SPJ-27-002", "salah"]);
    expect(Object.fromEntries(hasil)).toEqual({ 2026: 11, 2027: 2 });
  });
});
