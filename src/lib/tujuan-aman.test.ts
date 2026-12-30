import { describe, expect, it } from "vitest";
import { alamatLoginSetelahGantiSandi, tujuanAman, tujuanSetelahMasuk } from "./tujuan-aman";

describe("tujuanAman", () => {
  it("menerima path internal", () => {
    expect(tujuanAman("/lacak?x=1")).toBe("/lacak?x=1");
  });

  it("menolak alamat luar dan memakai bawaan", () => {
    for (const nilai of [
      "https://jahat.example",
      "//jahat.example",
      "/\\jahat.example",
      "lacak",
      "",
      null,
      undefined,
    ]) {
      expect(tujuanAman(nilai)).toBe("/");
    }
    expect(tujuanAman("/")).toBe("/");
    expect(tujuanAman("//x", "/lacak")).toBe("/lacak");
  });
});

describe("tujuanSetelahMasuk", () => {
  it("memakai callbackURL yang aman", () => {
    expect(tujuanSetelahMasuk("/lacak")).toBe("/lacak");
    expect(tujuanSetelahMasuk("/register?perhatian=1")).toBe("/register?perhatian=1");
    expect(tujuanSetelahMasuk("/berkas/SPJ-26-001")).toBe("/berkas/SPJ-26-001");
  });

  it("/login dan /ganti-sandi (dengan query atau subpath) diganti /", () => {
    for (const nilai of [
      "/login",
      "/login?pesan=sandi-diganti",
      "/login/",
      "/ganti-sandi",
      "/ganti-sandi?callbackURL=%2Flacak",
      "/ganti-sandi/",
      "/ganti-sandi#x",
    ]) {
      expect(tujuanSetelahMasuk(nilai), nilai).toBe("/");
    }
    // Hanya path yang persis, bukan awalan nama.
    expect(tujuanSetelahMasuk("/login-lain")).toBe("/login-lain");
  });

  it("alamat luar dan kosong menjadi /", () => {
    for (const nilai of [
      "https://jahat.example",
      "//jahat.example",
      "/\\jahat.example",
      "",
      null,
      undefined,
    ]) {
      expect(tujuanSetelahMasuk(nilai)).toBe("/");
    }
  });
});

describe("alamatLoginSetelahGantiSandi", () => {
  const urai = (alamat: string) => {
    const url = new URL(alamat, "http://aruna.lokal");
    return {
      path: url.pathname,
      pesan: url.searchParams.get("pesan"),
      callbackURL: url.searchParams.get("callbackURL"),
    };
  };

  it("ke /login dengan pesan berhasil dan halaman yang semula dibuka", () => {
    expect(urai(alamatLoginSetelahGantiSandi("/lacak"))).toEqual({
      path: "/login",
      pesan: "sandi-diganti",
      callbackURL: "/lacak",
    });
    expect(urai(alamatLoginSetelahGantiSandi("/register?perhatian=1")).callbackURL).toBe(
      "/register?perhatian=1",
    );
  });

  it("callbackURL /ganti-sandi, /login, atau alamat luar menjadi /", () => {
    for (const nilai of ["/ganti-sandi", "/login?pesan=x", "https://jahat.example", null]) {
      expect(urai(alamatLoginSetelahGantiSandi(nilai)).callbackURL, String(nilai)).toBe("/");
    }
  });
});
