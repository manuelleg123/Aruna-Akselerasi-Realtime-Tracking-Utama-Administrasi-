import { describe, expect, it, vi } from "vitest";
import { cobaKeluar, keluarDanMuatUlang, keluarSetelahGantiSandi, type DepKeluar } from "./keluar";

/** Tiga keadaan authClient.signOut(): berhasil, server menjawab 500, jaringan putus. */
const SIGN_OUT = {
  berhasil: () => Promise.resolve({ data: { success: true }, error: null }),
  server500: () =>
    Promise.resolve({ data: null, error: { status: 500, statusText: "Internal Server Error" } }),
  jaringanPutus: () => Promise.reject(new TypeError("Failed to fetch")),
} satisfies Record<string, DepKeluar["signOut"]>;

function dep(signOut: DepKeluar["signOut"]) {
  return { signOut, pindah: vi.fn<(tujuan: string) => void>() };
}

describe("cobaKeluar", () => {
  it("true hanya bila logout berhasil", async () => {
    expect(await cobaKeluar(SIGN_OUT.berhasil)).toBe(true);
    expect(await cobaKeluar(SIGN_OUT.server500)).toBe(false);
    expect(await cobaKeluar(SIGN_OUT.jaringanPutus)).toBe(false);
  });
});

describe("keluarDanMuatUlang (tombol Keluar)", () => {
  it("berhasil: pindah ke /login dengan muat ulang penuh", async () => {
    const d = dep(SIGN_OUT.berhasil);
    expect(await keluarDanMuatUlang(undefined, d)).toBe(true);
    expect(d.pindah).toHaveBeenCalledExactlyOnceWith("/login");
  });

  it("server menjawab 500: tidak pindah, hasil false", async () => {
    const d = dep(SIGN_OUT.server500);
    expect(await keluarDanMuatUlang(undefined, d)).toBe(false);
    expect(d.pindah).not.toHaveBeenCalled();
  });

  it("jaringan putus: tidak pindah, hasil false, tidak melempar", async () => {
    const d = dep(SIGN_OUT.jaringanPutus);
    await expect(keluarDanMuatUlang(undefined, d)).resolves.toBe(false);
    expect(d.pindah).not.toHaveBeenCalled();
  });
});

describe("keluarSetelahGantiSandi", () => {
  const tujuan = "/login?pesan=sandi-diganti&callbackURL=%2Flacak";

  it("berhasil: pindah ke /login dengan pesan", async () => {
    const d = dep(SIGN_OUT.berhasil);
    expect(await keluarSetelahGantiSandi(tujuan, d)).toBe(true);
    expect(d.pindah).toHaveBeenCalledExactlyOnceWith(tujuan);
  });

  it("server 500 atau jaringan putus: tetap pindah ke /login dengan pesan", async () => {
    for (const signOut of [SIGN_OUT.server500, SIGN_OUT.jaringanPutus]) {
      const d = dep(signOut);
      expect(await keluarSetelahGantiSandi(tujuan, d)).toBe(false);
      expect(d.pindah).toHaveBeenCalledExactlyOnceWith(tujuan);
    }
  });
});
