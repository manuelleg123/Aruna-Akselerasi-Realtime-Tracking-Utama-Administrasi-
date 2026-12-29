import { describe, expect, it } from "vitest";
import { pesanLogin } from "./pesan-login";

describe("pesanLogin", () => {
  it("menampilkan teks tetap untuk sandi-diganti", () => {
    expect(pesanLogin("sandi-diganti")).toBe(
      "Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.",
    );
  });

  it("nilai lain diabaikan dan isinya tidak pernah ditampilkan", () => {
    for (const nilai of [
      null,
      undefined,
      "",
      "Sandi-Diganti",
      " sandi-diganti",
      "<script>alert(1)</script>",
      "Akun Anda diblokir, hubungi 0812",
      "toString",
      "__proto__",
      "constructor",
    ]) {
      expect(pesanLogin(nilai), String(nilai)).toBeNull();
    }
  });
});
