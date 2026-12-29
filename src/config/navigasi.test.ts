import { describe, expect, it } from "vitest";
import { HAK_AKSES_BAWAAN, MENU_ADMIN, menuDiizinkan } from "@/lib/alur/akses";
import { type KunciMenu, ROLE } from "@/lib/alur/tipe";
import { judulUntuk, menuUntuk } from "./navigasi";

const kunci = (diizinkan: readonly KunciMenu[]) =>
  menuUntuk(diizinkan).map((kelompok) => kelompok.map((m) => m.kunci));

describe("menuUntuk", () => {
  it("Administrator: tiga kelompok dengan urutan tetap", () => {
    expect(kunci(MENU_ADMIN)).toEqual([["dashboard"], ["register", "lacak"], ["referensi", "admin"]]);
  });

  it("urutan tidak bergantung pada urutan hak akses", () => {
    expect(kunci(["lacak", "admin", "serah-terima", "dashboard", "register"])).toEqual([
      ["dashboard"],
      ["register", "serah-terima", "lacak"],
      ["admin"],
    ]);
  });

  it("kelompok kosong dibuang, jadi tidak ada pemisah di ujung atau berurutan", () => {
    expect(kunci(["lacak"])).toEqual([["lacak"]]);
    expect(kunci(["dashboard", "admin"])).toEqual([["dashboard"], ["admin"]]);
    expect(kunci([])).toEqual([]);
  });

  it("tidak ada menu Uji dependency untuk role mana pun", () => {
    for (const role of ROLE) {
      const semua = menuUntuk(menuDiizinkan({ role, admin: true }, HAK_AKSES_BAWAAN)).flat();
      expect(semua.map((m) => m.href)).not.toContain("/uji");
    }
  });
});

describe("judulUntuk", () => {
  it("memakai label menu yang baru", () => {
    expect(judulUntuk("/register")).toBe("Daftar Pengajuan Berkas");
    expect(judulUntuk("/admin/pengguna")).toBe("Panel Admin");
    expect(judulUntuk("/serah-terima/baru")).toBe("Serah Terima");
  });
});
