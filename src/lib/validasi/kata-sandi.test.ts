import { describe, expect, it } from "vitest";
import { z } from "zod";
import { skemaGantiKataSandi } from "./kata-sandi";

function galat(input: Record<string, string>) {
  const hasil = skemaGantiKataSandi.safeParse(input);
  return hasil.success ? {} : z.flattenError(hasil.error).fieldErrors;
}

describe("skemaGantiKataSandi", () => {
  it("menerima kata sandi baru yang sah", () => {
    expect(galat({ sandiLama: "awal12345", sandiBaru: "baru-aman-1", ulangiSandi: "baru-aman-1" })).toEqual({});
  });

  it("menolak kata sandi pendek, sama dengan yang lama, dan ulangan yang beda", () => {
    expect(galat({ sandiLama: "awal12345", sandiBaru: "pendek", ulangiSandi: "pendek" }).sandiBaru).toBeDefined();
    expect(galat({ sandiLama: "awal12345", sandiBaru: "awal12345", ulangiSandi: "awal12345" }).sandiBaru).toEqual([
      "Kata sandi baru harus berbeda dari kata sandi lama.",
    ]);
    expect(galat({ sandiLama: "awal12345", sandiBaru: "baru-aman-1", ulangiSandi: "baru-aman-2" }).ulangiSandi).toEqual([
      "Ulangan kata sandi tidak sama.",
    ]);
    expect(galat({ sandiLama: "", sandiBaru: "baru-aman-1", ulangiSandi: "baru-aman-1" }).sandiLama).toBeDefined();
  });
});
