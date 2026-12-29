import { describe, expect, it } from "vitest";
import { BATAS_WAKTU_BAWAAN } from "@/lib/alur/kalender";
import type { Berkas } from "@/lib/alur/tipe";
import { buatDataAwal } from "./dummy";
import { keBerkas, keKalender, keTanggalTeks, type BarisBerkas } from "./pemeta";

const tanggal = (t: string) => new Date(`${t}T00:00:00.000Z`);

/**
 * Berkas kontrak menjadi baris seperti hasil Prisma. Urutan baris checklist
 * dan butir dibalik agar pengurutan menurut konstanta ikut teruji.
 */
function keBaris(b: Berkas): BarisBerkas {
  return {
    nomor: b.id,
    nomorSt: b.nomorST,
    tanggalMulai: tanggal(b.mulai),
    tanggalSelesai: tanggal(b.selesai),
    penyerah: b.penyerah,
    status: b.status,
    pelaksana: { nama: b.pelaksana },
    penerima: { nama: b.penerima },
    tim: { nama: b.tim },
    kegiatan: { nama: b.kegiatan },
    tujuan: { nama: b.tujuan },
    kelengkapan: Object.entries(b.kelengkapan)
      .map(([kode, nilai]) => ({ kode, nilai: nilai ?? ("kosong" as const) }))
      .reverse(),
    pemeriksaan: Object.entries(b.pemeriksaan)
      .map(([kode, p]) => ({
        kode,
        nilai: p.nilai ?? ("kosong" as const),
        catatan: p.catatan ?? null,
        catatanSebelumnya: p.catatanSebelumnya ?? null,
      }))
      .reverse(),
    riwayat: b.riwayat
      .map((r, i) => ({
        id: i + 1,
        jenis: r.jenis,
        tahapKembali: r.tahap ?? null,
        keterangan: r.keterangan ?? null,
        waktu: new Date(r.waktu),
        oleh: { nama: r.oleh },
        butir: [...(r.butir ?? [])].reverse(),
      }))
      .reverse(),
  };
}

describe("keBerkas", () => {
  it("membaca kembali semua berkas dummy dengan isi yang sama", () => {
    const semua = buatDataAwal().berkas;
    expect(semua.length).toBeGreaterThan(50);
    for (const b of semua) {
      const hasil = keBerkas(keBaris(b));
      // Waktu disimpan UTC; bandingkan sebagai titik waktu.
      expect({
        ...hasil,
        riwayat: hasil.riwayat.map((r) => ({ ...r, waktu: Date.parse(r.waktu) })),
      }).toEqual({
        ...b,
        riwayat: b.riwayat.map((r) => ({ ...r, waktu: Date.parse(r.waktu) })),
      });
    }
  });

  it("nilai kosong menjadi null dan butir yang tidak ada di database juga null", () => {
    const [b] = buatDataAwal().berkas;
    const baris = { ...keBaris(b), kelengkapan: [{ kode: "st", nilai: "kosong" as const }], pemeriksaan: [] };
    const hasil = keBerkas(baris);
    expect(Object.values(hasil.kelengkapan).every((n) => n === null)).toBe(true);
    expect(hasil.pemeriksaan.ttd).toEqual({ nilai: null });
  });

  it("butir kembali diurutkan menurut checklist tahapnya", () => {
    const [b] = buatDataAwal().berkas;
    const baris = keBaris(b);
    baris.riwayat = [
      {
        id: 1,
        jenis: "diterima",
        tahapKembali: null,
        keterangan: null,
        waktu: new Date("2026-12-01T00:00:00Z"),
        oleh: { nama: "A" },
        butir: [],
      },
      {
        id: 2,
        jenis: "dikembalikan",
        tahapKembali: "ppk",
        keterangan: null,
        waktu: new Date("2026-12-02T00:00:00Z"),
        oleh: { nama: "A" },
        butir: [
          { kode: "laporan", catatan: "c" },
          { kode: "ttd", catatan: "a" },
          { kode: "visum", catatan: "b" },
        ],
      },
    ];
    expect(keBerkas(baris).riwayat[1].butir?.map((x) => x.kode)).toEqual(["ttd", "visum", "laporan"]);
  });

  it("riwayat dengan waktu sama diurutkan menurut id", () => {
    const [b] = buatDataAwal().berkas;
    const waktu = new Date("2026-12-01T00:00:00Z");
    const baris = keBaris(b);
    baris.riwayat = [
      { id: 9, jenis: "diperiksa", tahapKembali: null, keterangan: null, waktu, oleh: { nama: "A" }, butir: [] },
      { id: 3, jenis: "diterima", tahapKembali: null, keterangan: null, waktu, oleh: { nama: "A" }, butir: [] },
    ];
    expect(keBerkas(baris).riwayat.map((r) => r.jenis)).toEqual(["diterima", "diperiksa"]);
  });
});

describe("keKalender", () => {
  it("tanggal libur menjadi teks urut, batas dari tabel dengan bawaan untuk yang tidak ada", () => {
    const k = keKalender(
      [{ tanggal: tanggal("2027-01-01") }, { tanggal: tanggal("2026-12-24") }],
      [
        { kode: "ppk", hariKerja: 7 },
        { kode: "pemasukan", hariKerja: 4 },
      ],
    );
    expect(k.hariLibur).toEqual(["2026-12-24", "2027-01-01"]);
    expect(k.batas).toEqual({ ...BATAS_WAKTU_BAWAAN, ppk: 7, pemasukan: 4 });
  });

  it("kolom DATE dibaca sebagai tanggal UTC", () => {
    expect(keTanggalTeks(tanggal("2026-08-17"))).toBe("2026-08-17");
  });
});
