import { describe, expect, it } from "vitest";
import { buatDataAwal } from "@/lib/data/dummy";
import { KALENDER_BAWAAN, type Kalender } from "./kalender";
import { daftarPerhatian, infoBerkas } from "./ringkasan";
import { BATAS_TAHAP, batasTahapDari, lamaProsesPerTahap } from "./tahap";
import { batasPemasukan, hariKerjaAntara, hariTerlambat } from "./waktu";

const dengan = (ubah: Partial<Kalender>): Kalender => ({ ...KALENDER_BAWAAN, ...ubah });

describe("kalender dari tabel", () => {
  it("bawaan sama dengan konstanta lama", () => {
    expect(batasTahapDari(KALENDER_BAWAAN)).toEqual(BATAS_TAHAP);
    expect(batasPemasukan("2026-12-01")).toBe(batasPemasukan("2026-12-01", KALENDER_BAWAAN));
  });

  it("hari libur dari kalender ikut dilewati", () => {
    // Selasa 1 Des + 5 hari kerja = Selasa 8 Des. Dengan libur 3-4 Des, mundur ke Kamis 10 Des.
    expect(batasPemasukan("2026-12-01")).toBe("2026-12-08");
    const libur = dengan({ hariLibur: ["2026-12-03", "2026-12-04"] });
    expect(batasPemasukan("2026-12-01", libur)).toBe("2026-12-10");
    expect(hariTerlambat("2026-12-01", "2026-12-10T09:00:00+09:00")).toBe(2);
    expect(hariTerlambat("2026-12-01", "2026-12-10T09:00:00+09:00", libur)).toBe(0);
    expect(hariKerjaAntara("2026-12-02T09:00:00+09:00", "2026-12-07T09:00:00+09:00", libur)).toBe(1);
  });

  it("batas pemasukan dan batas tahap dari kalender", () => {
    const k = dengan({ batas: { ...KALENDER_BAWAAN.batas, pemasukan: 2, ppk: 9 } });
    expect(batasPemasukan("2026-12-01", k)).toBe("2026-12-03");
    expect(batasTahapDari(k).find((t) => t.tahap === "ppk")?.batas).toBe(9);
    expect(lamaProsesPerTahap([], k).find((t) => t.tahap === "ppk")?.batas).toBe(9);
  });

  it("mengubah batas mengubah keterlambatan dan perlu perhatian saat dibaca", () => {
    const semua = buatDataAwal().berkas;
    const sekarang = "2026-12-29T10:00:00+09:00";
    const longgar = dengan({
      batas: { pemasukan: 60, admin: 60, ppk: 60, ppspm: 60, bendahara: 60, pelaksana: 60 },
    });
    expect(daftarPerhatian(semua, sekarang).length).toBeGreaterThan(0);
    expect(daftarPerhatian(semua, sekarang, longgar)).toEqual([]);
    expect(semua.some((b) => infoBerkas(b).terlambat > 0)).toBe(true);
    expect(semua.every((b) => infoBerkas(b, longgar).terlambat === 0)).toBe(true);
  });
});
