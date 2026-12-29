import { describe, expect, it } from "vitest";
import type { DataAruna, Pengguna } from "@/lib/alur/tipe";
import { buatKataSandiAwal } from "@/lib/kata-sandi-awal";
import { skemaAksiAdmin } from "@/lib/validasi/aksi-admin";
import { jalankanAksi, type Aksi } from "./aksi";
import { tolakAksiAkun } from "./aturan-akun";
import { bedaAdmin } from "./beda-admin";
import { buatDataAwal } from "./dummy";

const WAKTU = "2026-12-29T10:00:00+09:00";
const cari = (data: DataAruna, id: string) => data.pengguna.find((u) => u.id === id)!;

function jalankan(data: DataAruna, oleh: string, aksi: Aksi) {
  const hasil = jalankanAksi(data, aksi, { oleh: cari(data, oleh), waktu: WAKTU });
  if (!hasil.ok) throw new Error(hasil.pesan);
  return hasil.data;
}

describe("buatKataSandiAwal", () => {
  it("12 karakter acak dalam tiga kelompok, tanpa huruf yang mudah tertukar", () => {
    const sandi = buatKataSandiAwal();
    expect(sandi).toMatch(/^[a-km-zA-HJ-NP-Z2-9]{4}-[a-km-zA-HJ-NP-Z2-9]{4}-[a-km-zA-HJ-NP-Z2-9]{4}$/);
    expect(sandi).not.toMatch(/[0O1lI]/);
  });

  it("berbeda untuk tiap akun", () => {
    const daftar = Array.from({ length: 500 }, buatKataSandiAwal);
    expect(new Set(daftar).size).toBe(daftar.length);
  });
});

describe("tolakAksiAkun", () => {
  const data = buatDataAwal();
  const ailsa = cari(data, "ailsa"); // Administrator
  const aktif = (u: Pengguna, a = true) => ({ ...u, aktif: a });

  it("hanya Administrator", () => {
    expect(tolakAksiAkun("nonaktifkan", cari(data, "dewi"), aktif(cari(data, "adi")), data.pengguna)).toMatch(
      /Hanya Administrator/,
    );
  });

  it("Administrator tidak bisa menonaktifkan atau mereset dirinya sendiri", () => {
    expect(tolakAksiAkun("nonaktifkan", ailsa, aktif(ailsa), data.pengguna)).toBe(
      "Anda tidak bisa menonaktifkan akun Anda sendiri.",
    );
    expect(tolakAksiAkun("resetSandi", ailsa, aktif(ailsa), data.pengguna)).toMatch(/Ganti kata sandi/);
  });

  it("pejabat dan Administrator dilepas dulu sebelum dinonaktifkan", () => {
    for (const id of ["wahyu", "harry", "ikhsan"]) {
      expect(tolakAksiAkun("nonaktifkan", ailsa, aktif(cari(data, id)), data.pengguna)).toMatch(
        /masih ditunjuk sebagai (PPK|PPSPM|Bendahara)\. Lepas penunjukannya dulu/,
      );
    }
    const adminLain = { ...cari(data, "adi"), admin: true };
    expect(tolakAksiAkun("nonaktifkan", ailsa, aktif(adminLain), data.pengguna)).toMatch(
      /masih ditunjuk sebagai Administrator/,
    );
    expect(tolakAksiAkun("nonaktifkan", ailsa, aktif(cari(data, "adi")), data.pengguna)).toBeNull();
  });

  it("reset kata sandi hanya untuk pegawai aktif; aktifkan hanya yang nonaktif", () => {
    const adi = cari(data, "adi");
    expect(tolakAksiAkun("resetSandi", ailsa, aktif(adi), data.pengguna)).toBeNull();
    expect(tolakAksiAkun("resetSandi", ailsa, aktif(adi, false), data.pengguna)).toMatch(/Aktifkan dulu/);
    expect(tolakAksiAkun("aktifkan", ailsa, aktif(adi), data.pengguna)).toMatch(/sudah aktif/);
    expect(tolakAksiAkun("aktifkan", ailsa, aktif(adi, false), data.pengguna)).toBeNull();
    expect(tolakAksiAkun("nonaktifkan", ailsa, aktif(adi, false), data.pengguna)).toMatch(/sudah nonaktif/);
    expect(tolakAksiAkun("aktifkan", ailsa, undefined, data.pengguna)).toBe("Pengguna tidak ditemukan.");
  });

  it("mengaktifkan Pimpinan kedua ditolak", () => {
    const pimpinanLama = { ...cari(data, "adi"), id: "99", role: "kepala" as const };
    expect(tolakAksiAkun("aktifkan", ailsa, aktif(pimpinanLama, false), data.pengguna)).toMatch(
      /Pimpinan saat ini: Cynthia/,
    );
  });
});

describe("bedaAdmin", () => {
  const data = buatDataAwal();

  it("ubah role dari Pengelola keuangan mencabut penunjukan", () => {
    const baru = jalankan(data, "ailsa", { jenis: "ubahRole", id: "wahyu", role: "pelaksana" });
    const beda = bedaAdmin(data, baru);
    expect(beda.pegawai).toEqual([expect.objectContaining({ id: "wahyu", role: "pelaksana" })]);
    expect(beda.penunjukan).toEqual([{ jabatan: "ppk", id: null }]);
    expect(beda.penggunaBaru).toEqual([]);
  });

  it("memindah penunjukan dan menunjuk Administrator", () => {
    const kosong = jalankan(data, "ailsa", { jenis: "tunjuk", jabatan: "ppk", id: null });
    expect(bedaAdmin(data, kosong).penunjukan).toEqual([{ jabatan: "ppk", id: null }]);
    const admin = jalankan(data, "ailsa", { jenis: "tunjukAdmin", id: "dewi" });
    expect(bedaAdmin(data, admin).pegawai).toEqual([{ id: "dewi", admin: true }]);
  });

  it("tambah pengguna dan ubah hak akses", () => {
    const tambah = jalankan(data, "ailsa", {
      jenis: "tambahPengguna",
      input: { nama: "Rani Rekaan", jabatan: "Pelaksana", role: "pelaksana", tim: "Sosial" },
    });
    expect(bedaAdmin(data, tambah).penggunaBaru).toEqual([
      expect.objectContaining({ nama: "Rani Rekaan", role: "pelaksana", tim: "Sosial" }),
    ]);
    const akses = jalankan(data, "ailsa", { jenis: "ubahAkses", role: "pj", menu: "dashboard", boleh: true });
    expect(bedaAdmin(data, akses).hakAkses).toEqual({ tambah: [{ role: "pj", menu: "dashboard" }], hapus: [] });
  });

  it("menolak pengguna yang hilang atau nama yang berubah", () => {
    expect(() => bedaAdmin(data, { ...data, pengguna: data.pengguna.slice(1) })).toThrow(/dinonaktifkan/);
    const ubahNama = data.pengguna.map((u, i) => (i === 0 ? { ...u, nama: "Lain" } : u));
    expect(() => bedaAdmin(data, { ...data, pengguna: ubahNama })).toThrow(/Nama dan jabatan/);
  });
});

describe("skemaAksiAdmin", () => {
  it("membuang kolom tambahan seperti pelaku", () => {
    expect(skemaAksiAdmin.parse({ jenis: "nonaktifkan", id: "7", oleh: "1" })).toEqual({
      jenis: "nonaktifkan",
      id: "7",
    });
  });

  it("username dinormalkan ke huruf kecil dan boleh bertanda hubung", () => {
    const hasil = skemaAksiAdmin.parse({
      jenis: "tambahPengguna",
      input: { nama: "Rani Rekaan", jabatan: "Pelaksana", role: "pelaksana", tim: "Sosial" },
      username: " Rani-PPPK ",
    });
    expect(hasil.jenis === "tambahPengguna" && hasil.username).toBe("rani-pppk");
  });

  it("menolak masukan yang salah", () => {
    for (const salah of [
      { jenis: "hapusPengguna", id: "7" },
      { jenis: "nonaktifkan", id: "u7" },
      { jenis: "ubahRole", id: "7", role: "admin" },
      { jenis: "tunjuk", jabatan: "kasubbag", id: "7" },
      {
        jenis: "tambahPengguna",
        input: { nama: "Rani", jabatan: "Pelaksana", role: "pelaksana", tim: "Sosial" },
        username: "rani rekaan",
      },
      { jenis: "tambahPengguna", input: { nama: "Rani", jabatan: "x", role: "pelaksana", tim: "" }, username: "rani" },
      // Aksi berkas tidak lewat server action admin.
      { jenis: "catatan", id: "SPJ-26-001", teks: "x" },
    ]) {
      expect(skemaAksiAdmin.safeParse(salah).success, JSON.stringify(salah).slice(0, 70)).toBe(false);
    }
  });
});
