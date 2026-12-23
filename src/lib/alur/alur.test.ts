import { describe, expect, it } from "vitest";
import { buatDataAwal } from "@/lib/data/dummy";
import { menuDiizinkan, HAK_AKSES_BAWAAN } from "./akses";
import { pemeriksaanKosong } from "./checklist";
import { panelAksi } from "./aksi";
import { tampilanLacak, SEMUA_ANGGOTA } from "./lacak";
import { infoBerkas, perluPerhatian, ringkasDashboard } from "./ringkasan";
import { langkahTercapai, posisiBerkas } from "./status";
import type { Berkas, KodeStatus } from "./tipe";
import { batasPemasukan, hariTerlambat, tanggalWIT } from "./waktu";

const data = buatDataAwal();
const pengguna = (id: string) => data.pengguna.find((u) => u.id === id)!;
const contoh = data.berkas[0];

/** Berkas dengan status dan waktu entri terakhir tertentu. */
function berkasDengan(status: KodeStatus, waktuTerakhir: string, tahap?: "penerimaan" | "pemeriksaan"): Berkas {
  return {
    ...contoh,
    status,
    riwayat: [
      { waktu: "2026-12-01T09:00:00+09:00", jenis: "diterima", oleh: "x" },
      { waktu: waktuTerakhir, jenis: status, oleh: "x", ...(tahap && { tahap }) },
    ],
  };
}

describe("waktu", () => {
  it("batas pemasukan = 5 hari kerja setelah surat tugas berakhir", () => {
    expect(batasPemasukan("2026-11-06")).toBe("2026-11-13");
    // Melewati akhir pekan dan libur Natal 25 Des.
    expect(batasPemasukan("2026-12-22")).toBe("2026-12-30");
  });

  it("kepatuhan dihitung dari hari kerja setelah batas", () => {
    expect(hariTerlambat("2026-11-06", "2026-11-13T15:00:00+09:00")).toBe(0);
    expect(hariTerlambat("2026-11-06", "2026-11-16T08:00:00+09:00")).toBe(1);
    expect(hariTerlambat("2026-11-06", "2026-11-02T08:00:00+09:00")).toBe(0);
  });

  it("tanggal memakai zona WIT", () => {
    expect(tanggalWIT("2026-11-12T20:00:00Z")).toBe("2026-11-13");
  });
});

describe("perlu perhatian", () => {
  it("lebih dari 2 hari kerja di pengelola atau PPK", () => {
    const b = berkasDengan("diterima", "2026-12-07T09:00:00+09:00");
    expect(perluPerhatian(b, "2026-12-09T10:00:00+09:00")).toBeNull();
    expect(perluPerhatian(b, "2026-12-10T10:00:00+09:00")).toBe(
      "Menunggu pemeriksaan PPK 3 hari kerja",
    );
    expect(perluPerhatian(berkasDengan("lengkap", "2026-12-07T09:00:00+09:00"), "2026-12-10")).toBe(
      "Lengkap, belum diteruskan 3 hari kerja",
    );
  });

  it("lebih dari 3 hari kerja di pelaksana", () => {
    const b = berkasDengan("dikembalikan", "2026-12-07T09:00:00+09:00", "pemeriksaan");
    expect(perluPerhatian(b, "2026-12-10T10:00:00+09:00")).toBeNull();
    expect(perluPerhatian(b, "2026-12-11T10:00:00+09:00")).toBe(
      "Belum diserahkan ulang 4 hari kerja",
    );
  });

  it("berkas di pembayaran atau selesai tidak pernah perlu perhatian", () => {
    expect(perluPerhatian(berkasDengan("bayar", "2026-11-01T09:00:00+09:00"), "2026-12-11")).toBeNull();
    expect(perluPerhatian(berkasDengan("selesai", "2026-11-01T09:00:00+09:00"), "2026-12-11")).toBeNull();
  });
});

describe("status dan langkah", () => {
  it("langkah Diperiksa PPK tidak ditandai bila dikembalikan saat penerimaan", () => {
    const tolak = berkasDengan("dikembalikan", "2026-12-07T09:00:00+09:00", "penerimaan");
    expect(langkahTercapai(tolak)).toEqual([true, false, false, false, false]);
    const kembali = berkasDengan("dikembalikan", "2026-12-07T09:00:00+09:00", "pemeriksaan");
    expect(langkahTercapai(kembali)).toEqual([true, true, false, false, false]);
  });

  it("posisi berkas mengikuti status", () => {
    expect(posisiBerkas({ ...contoh, status: "dikembalikan" })).toBe("Pelaksana");
    expect(posisiBerkas({ ...contoh, status: "bayar" })).toBe("Bendahara");
    expect(posisiBerkas({ ...contoh, status: "diterima", penerima: "Harry Setiawan, SE" })).toBe(
      "Harry Setiawan",
    );
  });
});

describe("aksi yang boleh", () => {
  const diterima = berkasDengan("diterima", "2026-12-07T09:00:00+09:00");
  const bayar = berkasDengan("bayar", "2026-12-07T09:00:00+09:00");
  const kembali = berkasDengan("dikembalikan", "2026-12-07T09:00:00+09:00", "pemeriksaan");

  it("hanya PPK yang memulai pemeriksaan", () => {
    expect(panelAksi(pengguna("wahyu"), diterima).tombol.map((t) => t.jenis)).toEqual(["periksa"]);
    const harry = panelAksi(pengguna("harry"), diterima);
    expect(harry.tombol).toEqual([]);
    expect(harry.keterangan).toMatch(/PPK/);
  });

  it("hanya Bendahara yang menyatakan selesai", () => {
    expect(panelAksi(pengguna("ikhsan"), bayar).tombol.map((t) => t.jenis)).toEqual(["selesai"]);
    expect(panelAksi(pengguna("harry"), bayar).tombol).toEqual([]);
    expect(panelAksi(pengguna("wahyu"), bayar).keterangan).toMatch(/Bendahara/);
  });

  it("Kasubbag menerima serah ulang dan satu-satunya yang mencatat pengendalian", () => {
    const dewi = panelAksi(pengguna("dewi"), kembali);
    expect(dewi.tombol.map((t) => t.jenis)).toEqual(["terimaUlang", "masihKurang"]);
    expect(dewi.catatanPengendalian).toBe(true);
    expect(panelAksi(pengguna("harry"), kembali).catatanPengendalian).toBe(false);
    expect(panelAksi(pengguna("dewi"), diterima).tombol).toEqual([]);
  });

  it("Pimpinan, PJ, pelaksana, dan admin hanya melihat", () => {
    // Ailsa: pelaksana yang ditunjuk Administrator; menjadi admin tidak menambah tombol.
    for (const id of ["cynthia", "cahyani", "adi", "ailsa"]) {
      for (const b of [diterima, bayar, kembali]) {
        const p = panelAksi(pengguna(id), b);
        expect(p.tombol).toEqual([]);
        expect(p.ubahKelengkapan || p.ubahPemeriksaan || p.catatanPengendalian).toBe(false);
      }
    }
  });

  it("tombol hasil pemeriksaan aktif sesuai checklist", () => {
    const diperiksa = {
      ...berkasDengan("diperiksa", "2026-12-07T09:00:00+09:00"),
      pemeriksaan: pemeriksaanKosong(),
    };
    const awal = panelAksi(pengguna("wahyu"), diperiksa);
    expect(awal.ubahPemeriksaan).toBe(true);
    expect(awal.tombol.every((t) => !t.aktif)).toBe(true);

    const semuaSesuai = Object.fromEntries(
      Object.keys(diperiksa.pemeriksaan).map((k) => [k, { nilai: "sesuai" }]),
    ) as Berkas["pemeriksaan"];
    const lengkap = panelAksi(pengguna("wahyu"), { ...diperiksa, pemeriksaan: semuaSesuai });
    expect(lengkap.tombol.find((t) => t.jenis === "lengkap")?.aktif).toBe(true);
    expect(lengkap.tombol.find((t) => t.jenis === "kembalikan")?.aktif).toBe(false);
  });
});

describe("hak akses menu", () => {
  it("menu bawaan per role", () => {
    expect(menuDiizinkan({ role: "kepala" }, HAK_AKSES_BAWAAN)).toEqual([
      "dashboard",
      "register",
      "lacak",
    ]);
    expect(menuDiizinkan({ role: "pj" }, HAK_AKSES_BAWAAN)).toEqual(["lacak"]);
  });

  it("Administrator: menu role asal ditambah menu Administrator", () => {
    expect(menuDiizinkan({ role: "pelaksana", admin: true }, HAK_AKSES_BAWAAN)).toEqual([
      "dashboard",
      "register",
      "lacak",
      "admin",
    ]);
    expect(menuDiizinkan({ role: "pengelola", admin: true }, HAK_AKSES_BAWAAN)).toEqual([
      "dashboard",
      "register",
      "serah-terima",
      "lacak",
      "admin",
    ]);
  });

  it("Lacak SPJ tetap terbuka walaupun tidak tercentang", () => {
    expect(menuDiizinkan({ role: "pelaksana" }, { ...HAK_AKSES_BAWAAN, pelaksana: [] })).toEqual([
      "lacak",
    ]);
  });
});

describe("dashboard", () => {
  const r = ringkasDashboard(data.berkas, "2026-12-12T10:00:00+09:00");

  it("berkas per status memuat Selesai dan jumlahnya sama dengan total", () => {
    expect(r.perStatus.map((s) => s.status)).toContain("selesai");
    expect(r.perStatus.reduce((a, s) => a + s.jumlah, 0)).toBe(r.totalBerkas);
    expect(r.perStatus.find((s) => s.status === "selesai")!.jumlah).toBeGreaterThan(0);
  });

  it("KPI konsisten dengan info per berkas", () => {
    const info = data.berkas.map(infoBerkas);
    expect(r.tepatWaktu.jumlah).toBe(info.filter((i) => i.terlambat === 0).length);
    expect(r.lengkapSaatDiserahkan.jumlah).toBe(info.filter((i) => i.lengkapSaatDiserahkan).length);
    expect(r.lolosPertama.dari).toBe(info.filter((i) => i.lolosPertama !== null).length);
    expect(r.lolosPertama.jumlah).toBeLessThanOrEqual(r.lolosPertama.dari);
  });

  it("kekurangan tersering dihitung dari pengembalian saat penerimaan", () => {
    expect(r.kekuranganTersering.length).toBeGreaterThan(0);
    const urut = r.kekuranganTersering.map((k) => k.jumlah);
    expect(urut).toEqual([...urut].sort((a, b) => b - a));
  });
});

describe("lacak SPJ", () => {
  it("pelaksana melihat SPJ sendiri tanpa yang Selesai", () => {
    const t = tampilanLacak(pengguna("adi"), data, null);
    expect(t.pilihan).toBeNull();
    expect(t.berkas.length).toBeGreaterThan(0);
    expect(t.berkas.every((b) => b.pelaksana === pengguna("adi").nama && b.status !== "selesai")).toBe(true);
  });

  it("PJ melihat SPJ timnya termasuk Selesai, dan hanya bisa memilih anggota tim", () => {
    const cahyani = pengguna("cahyani");
    const t = tampilanLacak(cahyani, data, null);
    expect(t.nilaiTerpilih).toBe(SEMUA_ANGGOTA);
    expect(t.berkas.every((b) => b.tim === "Sosial" || b.pelaksana === cahyani.nama)).toBe(true);
    const nilai = t.pilihan!.map((p) => p.nilai);
    expect(nilai).toContain(pengguna("ailsa").nama);
    expect(nilai).not.toContain(pengguna("adi").nama);
    // Pilihan di luar tim diabaikan.
    expect(tampilanLacak(cahyani, data, pengguna("adi").nama).nilaiTerpilih).toBe(SEMUA_ANGGOTA);
  });

  it("role lain bisa memilih pegawai mana pun", () => {
    const harry = pengguna("harry");
    const t = tampilanLacak(harry, data, pengguna("adi").nama);
    expect(t.nilaiTerpilih).toBe(pengguna("adi").nama);
    expect(t.judul).toBe("SPJ Adi Saputra Marbun");
    expect(tampilanLacak(harry, data, null).judul).toBe("SPJ saya");
  });
});
