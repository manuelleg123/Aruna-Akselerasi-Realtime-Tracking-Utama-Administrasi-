import { describe, expect, it } from "vitest";
import { tujuanAman } from "./tujuan-aman";

describe("tujuanAman", () => {
  it("menerima path internal", () => {
    expect(tujuanAman("/lacak?x=1")).toBe("/lacak?x=1");
  });

  it("menolak alamat luar dan memakai bawaan", () => {
    for (const nilai of ["https://jahat.example", "//jahat.example", "/\\jahat.example", "lacak", "", null, undefined]) {
      expect(tujuanAman(nilai)).toBe("/dashboard");
    }
    expect(tujuanAman("//x", "/lacak")).toBe("/lacak");
  });
});
