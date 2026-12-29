import { describe, expect, it } from "vitest";
import { KODE_KELENGKAPAN, KODE_PEMERIKSAAN, KODE_STATUS, type Berkas } from "@/lib/alur/tipe";
import { buatDataAwal } from "@/lib/data/dummy";
import { GalatDemo, petakanBerkasDemo, type PetaId } from "./demo";

/** Berkas dummy aplikasi (semua status) dengan nomor surat tugas demo. */
function berkasDemo(): Berkas[] {
  return buatDataAwal().berkas.map((b) => ({ ...b, nomorST: `DUMMY-${b.nomorST}` }));
}

function petaDari(daftar: Berkas[]): PetaId {
  const peta = (nama: Iterable<string>) => new Map([...new Set(nama)].map((n, i) => [n, i + 1]));
  return {
    pegawai: peta(daftar.flatMap((b) => [b.pelaksana, b.penerima, ...b.riwayat.map((r) => r.oleh)])),
    tim: peta(daftar.map((b) => b.tim)),
    kegiatan: peta(daftar.map((b) => b.kegiatan)),
    tujuan: peta(daftar.map((b) => b.tujuan)),
  };
}

function galat(daftar: unknown, peta: PetaId): string[] {
  try {
    petakanBerkasDemo(daftar, peta);
  } catch (e) {
    if (e instanceof GalatDemo) return e.daftar;
    throw e;
  }
  throw new Error("Seharusnya ditolak.");
}

describe("petakanBerkasDemo", () => {
  it("memetakan semua berkas dummy, semua status, tanpa kehilangan isi", () => {
    const daftar = berkasDemo();
    const peta = petaDari(daftar);
    const hasil = petakanBerkasDemo(daftar, peta);
    expect(hasil).toHaveLength(daftar.length);
    expect(new Set(hasil.map((b) => b.status))).toEqual(new Set(KODE_STATUS));

    hasil.forEach((h, i) => {
      const b = daftar[i];
      expect(h.nomor).toBe(b.id);
      expect(h.pelaksanaId).toBe(peta.pegawai.get(b.pelaksana));
      expect(h.tanggalMulai.toISOString().slice(0, 10)).toBe(b.mulai);
      // Semua butir checklist disimpan, urut menurut konstanta.
      expect(h.kelengkapan.map((k) => k.kode)).toEqual([...KODE_KELENGKAPAN]);
      expect(h.pemeriksaan.map((k) => k.kode)).toEqual([...KODE_PEMERIKSAAN]);
      for (const k of h.kelengkapan) {
        expect(k.nilai).toBe(b.kelengkapan[k.kode as keyof Berkas["kelengkapan"]] ?? "kosong");
      }
      expect(h.riwayat).toHaveLength(b.riwayat.length);
      h.riwayat.forEach((r, j) => {
        const asal = b.riwayat[j];
        expect(r.waktu.getTime()).toBe(new Date(asal.waktu).getTime());
        expect(r.tahapKembali).toBe(asal.tahap ?? null);
        expect(r.butir).toEqual(asal.butir ?? []);
      });
    });
  });

  it("menolak nama yang tidak ada di data awal", () => {
    const daftar = berkasDemo().slice(0, 1);
    const peta = petaDari(daftar);
    peta.pegawai.delete(daftar[0].pelaksana);
    peta.kegiatan.clear();
    const hasil = galat(daftar, peta);
    expect(hasil).toContainEqual(expect.stringContaining(`pelaksana "${daftar[0].pelaksana}" tidak ada`));
    expect(hasil).toContainEqual(expect.stringContaining("kegiatan"));
  });

  it("menolak status yang tidak sama dengan entri status terakhir", () => {
    const [b] = berkasDemo().filter((x) => x.status === "diperiksa");
    const hasil = galat([{ ...b, status: "selesai" }], petaDari([b]));
    expect(hasil).toContainEqual(expect.stringContaining("tidak sama dengan entri status terakhir"));
  });

  it("menolak nomor surat tugas tanpa awalan DUMMY- dan nomor berkas ganda", () => {
    const [a] = berkasDemo();
    const hasil = galat([{ ...a, nomorST: "001/ST/2026" }, a], petaDari([a]));
    expect(hasil).toContainEqual(expect.stringContaining('harus diawali "DUMMY-"'));
    expect(hasil).toContainEqual(expect.stringContaining("nomor berkas ganda"));
  });

  it("menolak riwayat yang tidak diawali diterima atau mundur waktunya", () => {
    const b = berkasDemo().find((x) => x.riwayat.length >= 3)!;
    const terbalik = { ...b, riwayat: [...b.riwayat].reverse() };
    const hasil = galat([terbalik], petaDari([b]));
    expect(hasil).toContainEqual(expect.stringContaining('entri riwayat pertama harus "diterima"'));
    expect(hasil).toContainEqual(expect.stringContaining("waktu lebih awal"));
  });
});
