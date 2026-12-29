import { describe, expect, it } from "vitest";
import { HAK_AKSES_BAWAAN, menuDiizinkan } from "@/lib/alur/akses";
import { MENU_DIATUR, ROLE, type KunciMenu } from "@/lib/alur/tipe";
import {
  alasanTolak,
  hakAksesUntukKlien,
  keHakAkses,
  keIdentitas,
  kePengguna,
  lingkupLacak,
  pesanKeputusan,
  putuskan,
  type BarisPegawai,
} from "./identitas";

// Nama rekaan.
function pegawai(ubah: Partial<BarisPegawai> = {}): BarisPegawai {
  return {
    id: 7,
    nama: "Rani Rekaan, S.Tr.Stat.",
    jabatan: "Pelaksana, Tim Sosial",
    role: "pelaksana",
    admin: false,
    aktif: true,
    wajibGantiSandi: false,
    tim: { nama: "Sosial" },
    penunjukan: null,
    ...ubah,
  };
}

const USER = { username: "rani.rekaan" };

/** Sama dengan isi hak_akses_menu.csv: 13 baris. */
const BARIS_HAK = [
  ...["dashboard", "register", "serah_terima", "lacak"].flatMap((menu) => [
    { role: "pengelola" as const, menu },
    { role: "kasubbag" as const, menu },
  ]),
  { role: "kepala" as const, menu: "dashboard" },
  { role: "kepala" as const, menu: "register" },
  { role: "kepala" as const, menu: "lacak" },
  { role: "pj" as const, menu: "lacak" },
  { role: "pelaksana" as const, menu: "lacak" },
];

function identitasAktif(ubah: Partial<BarisPegawai> = {}) {
  return keIdentitas(USER, pegawai(ubah));
}

describe("kePengguna", () => {
  it("memetakan pegawai ke tipe Pengguna dengan id pegawai", () => {
    expect(kePengguna(pegawai())).toEqual({
      id: "7",
      nama: "Rani Rekaan, S.Tr.Stat.",
      jabatan: "Pelaksana, Tim Sosial",
      role: "pelaksana",
      tim: "Sosial",
    });
  });

  it("mengisi penunjukan dan admin hanya bila benar", () => {
    const ppk = kePengguna(pegawai({ role: "pengelola", penunjukan: { jabatan: "ppk" }, admin: true }));
    expect(ppk).toMatchObject({ ppk: true, admin: true });
    expect(ppk).not.toHaveProperty("ppspm");
    expect(kePengguna(pegawai({ penunjukan: { jabatan: "bendahara" } })).bendahara).toBe(true);
    expect(kePengguna(pegawai({ penunjukan: { jabatan: "ppspm" } })).ppspm).toBe(true);
  });

  it("pegawai tanpa tim atau jabatan", () => {
    const p = kePengguna(pegawai({ role: "kepala", tim: null, jabatan: null }));
    expect(p).not.toHaveProperty("tim");
    expect(p.jabatan).toBe("");
  });
});

describe("keIdentitas dan alasanTolak", () => {
  it("tanpa sesi", () => {
    expect(keIdentitas(null, pegawai())).toEqual({ status: "tanpa-sesi" });
  });

  it("menolak akun tanpa pegawai dan pegawai nonaktif", () => {
    expect(keIdentitas(USER, null)).toEqual({ status: "ditolak", alasan: "tanpa-pegawai" });
    expect(identitasAktif({ aktif: false })).toEqual({ status: "ditolak", alasan: "nonaktif" });
    expect(alasanTolak(null)).toBe("tanpa-pegawai");
    expect(alasanTolak({ aktif: false })).toBe("nonaktif");
    expect(alasanTolak({ aktif: true })).toBeNull();
  });

  it("pegawai aktif membawa username dan tanda wajib ganti kata sandi", () => {
    expect(identitasAktif({ wajibGantiSandi: true })).toMatchObject({
      status: "aktif",
      pegawaiId: 7,
      username: "rani.rekaan",
      wajibGantiSandi: true,
    });
  });
});

describe("keHakAkses", () => {
  it("baris tabel menjadi matriks yang sama dengan hak akses bawaan", () => {
    expect(keHakAkses(BARIS_HAK)).toEqual(HAK_AKSES_BAWAAN);
  });

  it("role tanpa baris tidak punya menu; urutan mengikuti MENU_DIATUR", () => {
    const hak = keHakAkses([
      { role: "kepala", menu: "lacak" },
      { role: "kepala", menu: "dashboard" },
    ]);
    expect(hak.kepala).toEqual(["dashboard", "lacak"]);
    expect(hak.pengelola).toEqual([]);
  });
});

describe("putuskan", () => {
  const hak = keHakAkses(BARIS_HAK);

  it("urutan: login, akun ditolak, ganti kata sandi, lalu menu", () => {
    expect(putuskan({ status: "tanpa-sesi" }, hak, "lacak")).toEqual({ jenis: "login" });
    expect(putuskan({ status: "ditolak", alasan: "nonaktif" }, hak, "lacak")).toEqual({
      jenis: "akun-ditolak",
      alasan: "nonaktif",
    });
    // Admin yang wajib ganti kata sandi tetap ditolak, bahkan untuk Lacak SPJ.
    expect(putuskan(identitasAktif({ admin: true, wajibGantiSandi: true }), hak, "lacak")).toEqual({
      jenis: "ganti-sandi",
    });
    expect(putuskan(identitasAktif(), hak, "dashboard")).toEqual({
      jenis: "menu-ditolak",
      menu: "dashboard",
    });
    expect(putuskan(identitasAktif(), hak, "lacak")).toEqual({ jenis: "boleh" });
    expect(putuskan(identitasAktif(), hak)).toEqual({ jenis: "boleh" });
  });

  it("setiap role hanya boleh membuka menunya sendiri", () => {
    const semua: KunciMenu[] = [...MENU_DIATUR, "referensi", "admin"];
    for (const role of ROLE) {
      const identitas = identitasAktif({ role });
      if (identitas.status !== "aktif") throw new Error("harus aktif");
      const boleh = menuDiizinkan(identitas.pengguna, hak);
      for (const menu of semua) {
        expect(putuskan(identitas, hak, menu).jenis, `${role} ${menu}`).toBe(
          boleh.includes(menu) ? "boleh" : "menu-ditolak",
        );
      }
      expect(boleh.includes("admin"), role).toBe(false);
    }
  });

  it("Panel Admin hanya untuk Administrator", () => {
    expect(putuskan(identitasAktif({ admin: true }), hak, "admin").jenis).toBe("boleh");
    expect(putuskan(identitasAktif({ role: "pengelola" }), hak, "admin").jenis).toBe("menu-ditolak");
    expect(putuskan(identitasAktif({ role: "kepala" }), hak, "admin").jenis).toBe("menu-ditolak");
  });

  it("Data Referensi hanya untuk Kasubbag Umum dan Administrator, tidak dari matriks hak akses", () => {
    expect(putuskan(identitasAktif({ role: "kasubbag" }), hak, "referensi").jenis).toBe("boleh");
    expect(putuskan(identitasAktif({ admin: true }), hak, "referensi").jenis).toBe("boleh");
    for (const role of ["pengelola", "kepala", "pj", "pelaksana"] as const) {
      expect(putuskan(identitasAktif({ role }), hak, "referensi").jenis, role).toBe("menu-ditolak");
    }
    expect(pesanKeputusan({ jenis: "menu-ditolak", menu: "referensi" }, "pengelola")).toBe(
      "Menu Data Referensi tidak dibuka untuk role Pengelola keuangan.",
    );
    // Kasubbag tetap tidak bisa membuka Panel Admin.
    expect(putuskan(identitasAktif({ role: "kasubbag" }), hak, "admin").jenis).toBe("menu-ditolak");
    // Matriks hak akses kosong tidak menutup Data Referensi untuk Kasubbag.
    const kosong = keHakAkses([]);
    expect(putuskan(identitasAktif({ role: "kasubbag" }), kosong, "referensi").jenis).toBe("boleh");
  });

  it("mengikuti isi tabel, bukan hak akses bawaan", () => {
    const tertutup = keHakAkses(BARIS_HAK.filter((b) => !(b.role === "kepala" && b.menu === "register")));
    expect(putuskan(identitasAktif({ role: "kepala" }), tertutup, "register").jenis).toBe("menu-ditolak");
    // Lacak SPJ selalu terbuka, walaupun barisnya tidak ada.
    expect(putuskan(identitasAktif(), keHakAkses([]), "lacak").jenis).toBe("boleh");
  });
});

describe("pesanKeputusan", () => {
  it("memberi pesan yang jelas untuk setiap penolakan", () => {
    expect(pesanKeputusan({ jenis: "login" })).toMatch(/login ulang/);
    expect(pesanKeputusan({ jenis: "akun-ditolak", alasan: "nonaktif" })).toMatch(/dinonaktifkan/);
    expect(pesanKeputusan({ jenis: "ganti-sandi" })).toMatch(/kata sandi awal/);
    expect(pesanKeputusan({ jenis: "menu-ditolak", menu: "admin" }, "pelaksana")).toBe(
      "Menu Panel Admin tidak dibuka untuk role Pelaksana perjalanan dinas.",
    );
  });
});

describe("data identitas untuk peramban", () => {
  const hak = keHakAkses(BARIS_HAK);

  it("pengguna biasa hanya menerima baris role-nya, Administrator matriks lengkap", () => {
    const pelaksana = kePengguna(pegawai());
    const klien = hakAksesUntukKlien(pelaksana, hak);
    expect(klien.pelaksana).toEqual(["lacak"]);
    expect(klien.pengelola).toEqual([]);
    expect(klien.kasubbag).toEqual([]);
    expect(menuDiizinkan(pelaksana, klien)).toEqual(menuDiizinkan(pelaksana, hak));
    expect(hakAksesUntukKlien(kePengguna(pegawai({ admin: true })), hak)).toEqual(hak);
  });

  it("lingkup Lacak SPJ: pelaksana dirinya, PJ timnya, lainnya dan Administrator semua", () => {
    expect(lingkupLacak({ role: "pelaksana" })).toBe("diri");
    expect(lingkupLacak({ role: "pj" })).toBe("tim");
    for (const role of ["pengelola", "kasubbag", "kepala"] as const) {
      expect(lingkupLacak({ role })).toBe("semua");
    }
    expect(lingkupLacak({ role: "pelaksana", admin: true })).toBe("semua");
    expect(lingkupLacak({ role: "pj", admin: true })).toBe("semua");
  });
});
