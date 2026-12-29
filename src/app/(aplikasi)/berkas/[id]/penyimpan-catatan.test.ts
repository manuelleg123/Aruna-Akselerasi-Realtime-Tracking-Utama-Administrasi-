import { describe, expect, it, vi } from "vitest";
import type { KodePemeriksaan } from "@/lib/alur/tipe";
import {
  PenyimpanCatatanPPK,
  setelahCatatanTersimpan,
  type HasilKirim,
  type KirimCatatan,
} from "./penyimpan-catatan";

/** Janji yang diselesaikan dari luar, untuk meniru penyimpanan yang masih berjalan. */
function tertunda<T>() {
  let selesai!: (nilai: T) => void;
  const janji = new Promise<T>((r) => (selesai = r));
  return { janji, selesai };
}

const kosong = () => "";
const GAGAL: HasilKirim = { ok: false, pesan: "Pemeriksaan dokumen dilakukan oleh PPK saat berkas berstatus Diperiksa PPK." };

describe("PenyimpanCatatanPPK.simpanSemua", () => {
  it("tanpa draf: berhasil tanpa mengirim apa pun", async () => {
    const kirim = vi.fn<KirimCatatan>();
    expect(await new PenyimpanCatatanPPK(kirim).simpanSemua({}, kosong)).toEqual({ ok: true });
    expect(kirim).not.toHaveBeenCalled();
  });

  it("menunggu penyimpanan yang masih berjalan dan memakai hasilnya", async () => {
    const t = tertunda<HasilKirim>();
    const kirim = vi.fn<KirimCatatan>(() => t.janji);
    const p = new PenyimpanCatatanPPK(kirim);
    void p.simpan("visum", "Cap visum belum ada", ""); // dari jeda mengetik

    let beres = false;
    const semua = p.simpanSemua({ visum: "Cap visum belum ada" }, kosong).then((h) => {
      beres = true;
      return h;
    });
    await Promise.resolve();
    expect(beres).toBe(false); // belum selesai selama penyimpanan masih berjalan
    expect(kirim).toHaveBeenCalledTimes(1); // teks yang sama tidak dikirim dua kali

    t.selesai({ ok: true });
    expect(await semua).toEqual({ ok: true });
  });

  it("penyimpanan yang masih berjalan lalu gagal: hasil gagal dengan pesan jelas", async () => {
    const t = tertunda<HasilKirim>();
    const p = new PenyimpanCatatanPPK(() => t.janji);
    void p.simpan("visum", "Cap visum belum ada", "");
    const semua = p.simpanSemua({ visum: "Cap visum belum ada" }, kosong);
    t.selesai(GAGAL);

    const hasil = await semua;
    expect(hasil.ok).toBe(false);
    if (hasil.ok) return;
    expect(hasil.gagal).toEqual([{ kode: "visum", pesan: GAGAL.pesan }]);
    expect(hasil.pesan).toContain("Visum dan cap sesuai lokasi dan tanggal tujuan");
    expect(hasil.pesan).toContain("belum tersimpan");
    expect(hasil.pesan).toContain(GAGAL.pesan);
    expect(hasil.pesan).toContain("Teks yang Anda ketik tetap ada");
  });

  it("penyimpanan yang masih berjalan, tanpa draf baru, tetap ditunggu", async () => {
    const t = tertunda<HasilKirim>();
    const p = new PenyimpanCatatanPPK(() => t.janji);
    void p.simpan("ttd", "Tanda tangan PPK belum ada", "");
    const semua = p.simpanSemua({}, kosong);
    t.selesai(GAGAL);
    expect((await semua).ok).toBe(false);
  });

  it("gagal jaringan (janji ditolak) juga dilaporkan gagal", async () => {
    const p = new PenyimpanCatatanPPK(() => Promise.reject(new Error("offline")));
    const hasil = await p.simpanSemua({ kuitansi: "Nominal tidak sesuai" }, kosong);
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.pesan).toContain("Gagal menghubungi server.");
  });

  it("satu berhasil, satu gagal: hanya yang gagal dilaporkan", async () => {
    const kirim: KirimCatatan = async (kode) => (kode === "laporan" ? GAGAL : { ok: true });
    const hasil = await new PenyimpanCatatanPPK(kirim).simpanSemua(
      { visum: "Cap belum ada", laporan: "Hasil per hari belum ada" },
      kosong,
    );
    expect(hasil.ok).toBe(false);
    if (!hasil.ok) expect(hasil.gagal.map((g) => g.kode)).toEqual(["laporan"]);
  });

  it("teks yang gagal disimpan dikirim ulang (tidak hilang) pada percobaan berikutnya", async () => {
    const kirim = vi
      .fn<KirimCatatan>()
      .mockResolvedValueOnce(GAGAL)
      .mockResolvedValueOnce({ ok: true });
    const p = new PenyimpanCatatanPPK(kirim);
    const draf = { visum: "Cap visum belum ada" };

    expect((await p.simpanSemua(draf, kosong)).ok).toBe(false);
    expect(await p.simpanSemua(draf, kosong)).toEqual({ ok: true });
    expect(kirim.mock.calls).toEqual([
      ["visum", "Cap visum belum ada"],
      ["visum", "Cap visum belum ada"],
    ]);
  });

  it("teks yang sama dengan yang tersimpan di server tidak dikirim", async () => {
    const kirim = vi.fn<KirimCatatan>();
    const tersimpan = (k: KodePemeriksaan) => (k === "visum" ? "Sudah ada" : "");
    expect(await new PenyimpanCatatanPPK(kirim).simpanSemua({ visum: "Sudah ada" }, tersimpan)).toEqual({
      ok: true,
    });
    expect(kirim).not.toHaveBeenCalled();
  });
});

describe("setelahCatatanTersimpan", () => {
  it("catatan gagal disimpan: tombol perpindahan status tidak dijalankan", async () => {
    const tombol = vi.fn(async () => ({ ok: true }));
    const p = new PenyimpanCatatanPPK(async () => GAGAL);
    const hasil = await setelahCatatanTersimpan(
      () => p.simpanSemua({ visum: "Cap visum belum ada" }, kosong),
      tombol,
    );
    expect(tombol).not.toHaveBeenCalled();
    expect(hasil.tersimpan).toBe(false);
    if (!hasil.tersimpan) expect(hasil.pesan).toContain("belum tersimpan");
  });

  it("catatan tersimpan: tombol dijalankan sesudahnya", async () => {
    const urutan: string[] = [];
    const t = tertunda<HasilKirim>();
    const p = new PenyimpanCatatanPPK(() => {
      urutan.push("simpan catatan");
      return t.janji;
    });
    const jalan = setelahCatatanTersimpan(
      () => p.simpanSemua({ visum: "Cap visum belum ada" }, kosong),
      async () => {
        urutan.push("tombol");
        return { ok: true };
      },
    );
    await Promise.resolve();
    expect(urutan).toEqual(["simpan catatan"]);
    t.selesai({ ok: true });
    expect(await jalan).toEqual({ tersimpan: true, hasil: { ok: true } });
    expect(urutan).toEqual(["simpan catatan", "tombol"]);
  });

  it("tanpa penyimpan catatan: tombol langsung dijalankan", async () => {
    const tombol = vi.fn(async () => "ok");
    expect(await setelahCatatanTersimpan(undefined, tombol)).toEqual({ tersimpan: true, hasil: "ok" });
  });
});
