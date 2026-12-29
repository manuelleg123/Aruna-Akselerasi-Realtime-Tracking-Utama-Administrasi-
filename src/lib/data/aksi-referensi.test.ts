import { describe, expect, it } from "vitest";
import { config as configProxy } from "@/proxy";
import { judulUntuk, menuUntuk } from "@/config/navigasi";
import { bolehKelolaReferensi, HAK_AKSES_BAWAAN, menuDiizinkan } from "@/lib/alur/akses";
import { ROLE, type Role } from "@/lib/alur/tipe";
import { JENIS_REFERENSI, skemaAksiReferensi, type AksiReferensi } from "@/lib/validasi/aksi-referensi";
import {
  kunciNama,
  rapikanNama,
  tolakAksiReferensi,
  tolakPilihanSerahTerima,
  type BarisReferensi,
} from "./aturan-referensi";

// Nama rekaan.
const DAFTAR: Pick<BarisReferensi, "id" | "nama" | "aktif">[] = [
  { id: "1", nama: "Survei Rekaan A", aktif: true },
  { id: "2", nama: "Distrik Rekaan Lama", aktif: false },
  { id: "3", nama: "Pendataan Rekaan B", aktif: true },
];
const KASUBBAG = { role: "kasubbag" as Role, admin: false };
const ADMIN = { role: "pelaksana" as Role, admin: true };
const LAIN: Role[] = ["pengelola", "kepala", "pj", "pelaksana"];

describe("hak menu Data Referensi", () => {
  it("Kasubbag Umum dan Administrator; role lain tidak", () => {
    expect(bolehKelolaReferensi(KASUBBAG)).toBe(true);
    expect(bolehKelolaReferensi(ADMIN)).toBe(true);
    for (const role of LAIN) expect(bolehKelolaReferensi({ role }), role).toBe(false);
  });

  it("muncul di sidebar sebelum Panel Admin; Kasubbag tidak mendapat Panel Admin", () => {
    const kasubbag = menuDiizinkan(KASUBBAG, HAK_AKSES_BAWAAN);
    expect(kasubbag).toContain("referensi");
    expect(kasubbag).not.toContain("admin");
    expect(menuUntuk(kasubbag).at(-1)?.map((m) => m.href)).toEqual(["/referensi"]);
    expect(menuUntuk(menuDiizinkan(ADMIN, HAK_AKSES_BAWAAN)).at(-1)?.map((m) => m.kunci)).toEqual([
      "referensi",
      "admin",
    ]);
    for (const role of ROLE.filter((r) => r !== "kasubbag")) {
      expect(menuDiizinkan({ role }, HAK_AKSES_BAWAAN), role).not.toContain("referensi");
    }
    expect(judulUntuk("/referensi")).toBe("Data Referensi");
  });

  it("dilindungi proxy (wajib login)", () => {
    expect(configProxy.matcher).toContain("/referensi/:path*");
  });
});

describe("rapikanNama dan kunciNama", () => {
  it("spasi berlebih dirapikan, pembanding tanpa huruf besar kecil", () => {
    expect(rapikanNama("  Survei   Harga\tRekaan  ")).toBe("Survei Harga Rekaan");
    expect(kunciNama(" SURVEI  rekaan a ")).toBe(kunciNama("Survei Rekaan A"));
  });
});

for (const jenis of JENIS_REFERENSI) {
  const tambah = (nama: string): AksiReferensi => ({ aksi: "tambah", jenis, nama });

  describe(`tolakAksiReferensi (${jenis})`, () => {
    it("Kasubbag Umum dan Administrator diterima", () => {
      expect(tolakAksiReferensi(tambah("Data Rekaan Baru"), KASUBBAG, DAFTAR)).toBeNull();
      expect(tolakAksiReferensi(tambah("Data Rekaan Baru"), ADMIN, DAFTAR)).toBeNull();
      expect(tolakAksiReferensi({ aksi: "nonaktifkan", jenis, id: "1" }, ADMIN, DAFTAR)).toBeNull();
      expect(tolakAksiReferensi({ aksi: "aktifkan", jenis, id: "2" }, KASUBBAG, DAFTAR)).toBeNull();
      expect(
        tolakAksiReferensi({ aksi: "gantiNama", jenis, id: "1", nama: "Survei Rekaan A1" }, KASUBBAG, DAFTAR),
      ).toBeNull();
    });

    it("role lain ditolak, untuk setiap aksi", () => {
      const aksi: AksiReferensi[] = [
        tambah("Data Rekaan Baru"),
        { aksi: "gantiNama", jenis, id: "1", nama: "Survei Rekaan Z" },
        { aksi: "nonaktifkan", jenis, id: "1" },
        { aksi: "aktifkan", jenis, id: "2" },
      ];
      for (const role of LAIN) {
        for (const a of aksi) {
          expect(tolakAksiReferensi(a, { role }, DAFTAR), `${role} ${a.aksi}`).toMatch(
            /hanya bisa diubah Kasubbag Umum dan Administrator/,
          );
        }
      }
    });

    it("nama kembar ditolak tanpa membedakan huruf besar kecil dan spasi, termasuk yang nonaktif", () => {
      expect(tolakAksiReferensi(tambah("  survei   REKAAN a "), KASUBBAG, DAFTAR)).toMatch(
        /"Survei Rekaan A" sudah ada\.$/,
      );
      expect(tolakAksiReferensi(tambah("distrik rekaan lama"), KASUBBAG, DAFTAR)).toMatch(
        /sudah ada tetapi nonaktif\. Aktifkan kembali/,
      );
      expect(
        tolakAksiReferensi({ aksi: "gantiNama", jenis, id: "3", nama: "SURVEI REKAAN A" }, ADMIN, DAFTAR),
      ).toMatch(/sudah ada/);
    });

    it("ganti nama ke huruf besar kecil berbeda dari dirinya sendiri boleh; nama sama ditolak", () => {
      expect(
        tolakAksiReferensi({ aksi: "gantiNama", jenis, id: "1", nama: "Survei rekaan A" }, ADMIN, DAFTAR),
      ).toBeNull();
      expect(
        tolakAksiReferensi({ aksi: "gantiNama", jenis, id: "1", nama: " Survei  Rekaan A " }, ADMIN, DAFTAR),
      ).toBe("Nama tidak berubah.");
    });

    it("nama kosong atau terlalu panjang ditolak", () => {
      expect(tolakAksiReferensi(tambah("   "), KASUBBAG, DAFTAR)).toMatch(/wajib diisi/);
      expect(tolakAksiReferensi(tambah("x".repeat(192)), KASUBBAG, DAFTAR)).toMatch(/paling banyak 191/);
    });

    it("status yang sudah sama dan data tak dikenal ditolak", () => {
      expect(tolakAksiReferensi({ aksi: "nonaktifkan", jenis, id: "2" }, ADMIN, DAFTAR)).toMatch(
        /sudah nonaktif/,
      );
      expect(tolakAksiReferensi({ aksi: "aktifkan", jenis, id: "1" }, ADMIN, DAFTAR)).toMatch(/sudah aktif/);
      expect(tolakAksiReferensi({ aksi: "nonaktifkan", jenis, id: "99" }, ADMIN, DAFTAR)).toMatch(
        /tidak ditemukan/,
      );
    });
  });

  describe(`tolakPilihanSerahTerima (${jenis})`, () => {
    it("data nonaktif atau tidak dikenal ditolak; yang aktif diterima", () => {
      expect(tolakPilihanSerahTerima(jenis, "Distrik Rekaan Lama", { aktif: false })).toMatch(
        /sudah dinonaktifkan dan tidak bisa dipakai untuk serah terima baru/,
      );
      expect(tolakPilihanSerahTerima(jenis, "Tidak Ada", null)).toMatch(/tidak ditemukan/);
      expect(tolakPilihanSerahTerima(jenis, "Survei Rekaan A", { aktif: true })).toBeNull();
    });
  });
}

describe("skemaAksiReferensi", () => {
  it("menolak jenis lain, aksi hapus, dan id yang bukan angka", () => {
    expect(skemaAksiReferensi.safeParse({ aksi: "tambah", jenis: "tim", nama: "X" }).success).toBe(false);
    expect(skemaAksiReferensi.safeParse({ aksi: "hapus", jenis: "kegiatan", id: "1" }).success).toBe(false);
    expect(skemaAksiReferensi.safeParse({ aksi: "aktifkan", jenis: "tujuan", id: "1 OR 1" }).success).toBe(
      false,
    );
    expect(skemaAksiReferensi.safeParse({ aksi: "nonaktifkan", jenis: "tujuan", id: "4" }).success).toBe(true);
  });
});
