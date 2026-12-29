import { describe, expect, it } from "vitest";
import { hariKerjaWIT } from "./hari-kerja-wit";

describe("hariKerjaWIT (scripts/pengingat.ts)", () => {
  it("memakai tanggal WIT, bukan tanggal UTC", () => {
    // Senin 4 Jan 2027 pukul 08.00 WIT = Minggu 3 Jan 2027 pukul 23.00 UTC.
    expect(hariKerjaWIT(new Date("2027-01-03T23:00:00Z"), [])).toEqual({
      tanggal: "2027-01-04",
      hariKerja: true,
    });
    // Sabtu 2 Jan 2027 pukul 08.00 WIT = Jumat 1 Jan 2027 pukul 23.00 UTC.
    expect(hariKerjaWIT(new Date("2027-01-01T23:00:00Z"), [])).toEqual({
      tanggal: "2027-01-02",
      hariKerja: false,
    });
  });

  it("hari libur dari tabel, bukan daftar sementara di kode", () => {
    const rabu = new Date("2026-12-30T00:00:00Z"); // Rabu 30 Des 2026 pukul 09.00 WIT
    expect(hariKerjaWIT(rabu, []).hariKerja).toBe(true);
    expect(hariKerjaWIT(rabu, ["2026-12-30"]).hariKerja).toBe(false);
    // 25 Des ada di daftar sementara, tetapi bila tabel tidak memuatnya, tetap hari kerja.
    expect(hariKerjaWIT(new Date("2026-12-25T00:00:00Z"), []).hariKerja).toBe(true);
  });
});
