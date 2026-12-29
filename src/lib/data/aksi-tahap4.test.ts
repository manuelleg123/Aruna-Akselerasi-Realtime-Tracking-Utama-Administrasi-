import { describe, expect, it } from "vitest";
import type { DataAruna } from "@/lib/alur/tipe";
import { skemaAksiBerkas } from "@/lib/validasi/aksi-berkas";
import { jalankanAksi, type Aksi } from "./aksi";
import { bedaBerkas } from "./beda-berkas";
import { buatDataAwal } from "./dummy";

const WAKTU = "2026-12-12T10:00:00+09:00";

function jalankan(data: DataAruna, id: string, aksi: Aksi, waktu = WAKTU) {
  return jalankanAksi(data, aksi, { oleh: data.pengguna.find((u) => u.id === id)!, waktu });
}

const input = (data: DataAruna) => ({
  pelaksana: data.pengguna.find((u) => u.id === "adi")!.nama,
  kegiatan: data.kegiatan[0],
  nomorST: "B-77/ST/XII/2026",
  tujuan: data.distrik[0],
  mulai: "2026-12-01",
  selesai: "2026-12-03",
  penyerah: "",
});

describe("nomor berkas baru", () => {
  it("memakai urutan dari penomoran dan tahun menurut WIT", () => {
    const data = { ...buatDataAwal(), urutBerkas: 7 };
    const hasil = jalankan(data, "dewi", { jenis: "serahTerima", input: input(data) });
    expect(hasil.ok && hasil.idBerkas).toBe("SPJ-26-007");
  });

  it("31 Desember pukul 16.00 UTC sudah 1 Januari di WIT", () => {
    const data = { ...buatDataAwal(), urutBerkas: 1 };
    const hasil = jalankan(data, "dewi", { jenis: "serahTerima", input: input(data) }, "2026-12-31T16:00:00Z");
    expect(hasil.ok && hasil.idBerkas).toBe("SPJ-27-001");
    const sebelum = jalankan(data, "dewi", { jenis: "serahTerima", input: input(data) }, "2026-12-31T14:59:00Z");
    expect(sebelum.ok && sebelum.idBerkas).toBe("SPJ-26-001");
  });
});

describe("catatan pengendalian (keputusan desain nomor 11)", () => {
  it("Kepala BPS dan Kasubbag boleh menulis, role lain ditolak", () => {
    const data = buatDataAwal();
    const id = data.berkas[0].id;
    for (const boleh of ["cynthia", "dewi"]) {
      const hasil = jalankan(data, boleh, { jenis: "catatan", id, teks: "Segera ditindaklanjuti" });
      expect(hasil.ok, boleh).toBe(true);
    }
    for (const tolak of ["harry", "wahyu", "cahyani", "adi"]) {
      const hasil = jalankan(data, tolak, { jenis: "catatan", id, teks: "Segera" });
      expect(hasil.ok, tolak).toBe(false);
      if (!hasil.ok) expect(hasil.pesan).toBe("Catatan pengendalian hanya untuk Kasubbag Umum dan Kepala BPS.");
    }
  });
});

describe("skemaAksiBerkas", () => {
  it("membuang pelaku dan waktu kiriman peramban", () => {
    const hasil = skemaAksiBerkas.parse({
      jenis: "berkas",
      id: "SPJ-26-001",
      aksi: "terimaPPK",
      oleh: "Orang Lain",
      waktu: "2020-01-01T00:00:00Z",
    });
    expect(hasil).toEqual({ jenis: "berkas", id: "SPJ-26-001", aksi: "terimaPPK" });
  });

  it("menolak jenis, aksi, kode, dan nilai yang tidak dikenal", () => {
    for (const salah of [
      { jenis: "hapusBerkas", id: "SPJ-26-001" },
      { jenis: "berkas", id: "SPJ-26-001", aksi: "lompatSelesai" },
      { jenis: "isiPemeriksaan", id: "SPJ-26-001", kode: "st", nilai: "sesuai" },
      { jenis: "isiKelengkapan", id: "SPJ-26-001", kode: "st", nilai: "sesuai" },
      { jenis: "catatan", id: "", teks: "x" },
      { jenis: "catatan", id: "SPJ-26-001", teks: "x".repeat(2001) },
      // Aksi Panel Admin tidak lewat server action berkas.
      { jenis: "ubahRole", id: "1", role: "kepala" },
    ]) {
      expect(skemaAksiBerkas.safeParse(salah).success, JSON.stringify(salah).slice(0, 60)).toBe(false);
    }
  });

  it("serah terima memakai skema form yang sama", () => {
    const data = buatDataAwal();
    expect(skemaAksiBerkas.safeParse({ jenis: "serahTerima", input: input(data) }).success).toBe(true);
    expect(
      skemaAksiBerkas.safeParse({ jenis: "serahTerima", input: { ...input(data), nomorST: "" } }).success,
    ).toBe(false);
  });
});

describe("bedaBerkas", () => {
  const data = buatDataAwal();
  const awal = data.berkas.find((b) => b.status === "diperiksa")!;

  it("perpindahan status: status baru dan satu entri riwayat", () => {
    const lengkap = {
      ...awal,
      kelengkapan: Object.fromEntries(Object.keys(awal.kelengkapan).map((k) => [k, "ada"])) as typeof awal.kelengkapan,
    };
    const hasil = jalankan({ ...data, berkas: [lengkap] }, "dewi", {
      jenis: "berkas",
      id: awal.id,
      aksi: "teruskanPPK",
    });
    if (!hasil.ok) throw new Error(hasil.pesan);
    const beda = bedaBerkas(lengkap, hasil.data.berkas[0]);
    expect(beda.status).toBe("diteruskan_ppk");
    expect(beda.riwayatBaru).toHaveLength(1);
    expect(beda.riwayatBaru[0]).toMatchObject({ jenis: "diteruskan_ppk", waktu: WAKTU });
    expect(beda.kelengkapan).toEqual([]);
  });

  it("isi checklist: hanya butir yang berubah, tanpa riwayat", () => {
    const hasil = jalankan({ ...data, berkas: [awal] }, "dewi", {
      jenis: "isiKelengkapan",
      id: awal.id,
      kode: "kuitansi",
      nilai: "tidak",
    });
    if (!hasil.ok) throw new Error(hasil.pesan);
    expect(bedaBerkas(awal, hasil.data.berkas[0])).toEqual({
      status: null,
      kelengkapan: [{ kode: "kuitansi", nilai: "tidak" }],
      pemeriksaan: [],
      riwayatBaru: [],
    });
  });

  it("menolak riwayat lama yang berubah atau hilang dan status yang tidak sesuai riwayat", () => {
    const ubahLama = { ...awal, riwayat: [{ ...awal.riwayat[0], oleh: "Orang Lain" }, ...awal.riwayat.slice(1)] };
    expect(() => bedaBerkas(awal, ubahLama)).toThrow("Riwayat lama tidak boleh diubah.");
    expect(() => bedaBerkas(awal, { ...awal, riwayat: awal.riwayat.slice(1) })).toThrow(
      "Riwayat hanya boleh bertambah.",
    );
    expect(() => bedaBerkas(awal, { ...awal, status: "selesai" })).toThrow(/entri status terakhir/);
  });
});
