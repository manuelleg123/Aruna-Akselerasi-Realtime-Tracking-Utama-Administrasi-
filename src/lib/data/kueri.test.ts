import { describe, expect, it } from "vitest";
import { tampilanLacak } from "@/lib/alur/lacak";
import { ambilDaftarBerkas, ambilDataDashboard } from "./kueri";
import { buatDataAwal } from "./dummy";

const SEKARANG = "2026-12-12T10:00:00+09:00";

describe("perlu perhatian", () => {
  it("urut dari yang paling lama tertahan", () => {
    const { perhatian } = ambilDataDashboard(buatDataAwal(), SEKARANG);
    expect(perhatian.length).toBeGreaterThan(5);
    const hari = perhatian.map((p) => p.hari);
    expect(hari).toEqual([...hari].sort((a, b) => b - a));
  });

  it("saringan Daftar Pengajuan Berkas cocok dengan jumlah di dashboard", () => {
    const data = buatDataAwal();
    const { perhatian } = ambilDataDashboard(data, SEKARANG);
    const tersaring = ambilDaftarBerkas(data, { perhatian: true }, SEKARANG);
    expect(tersaring.map((x) => x.berkas.id).sort()).toEqual(
      perhatian.map((p) => p.berkas.id).sort(),
    );
  });
});

describe("Lacak SPJ untuk Administrator", () => {
  it("admin ber-role pelaksana bisa memilih SPJ pegawai mana pun", () => {
    const data = buatDataAwal();
    const ailsa = data.pengguna.find((u) => u.id === "ailsa")!;
    const t = tampilanLacak(ailsa, data, "Adi Saputra Marbun, S.Tr.Stat.");
    expect(t.pilihan).not.toBeNull();
    expect(t.nilaiTerpilih).toBe("Adi Saputra Marbun, S.Tr.Stat.");
  });

  it("pelaksana biasa hanya melihat SPJ sendiri", () => {
    const data = buatDataAwal();
    const adi = data.pengguna.find((u) => u.id === "adi")!;
    expect(tampilanLacak(adi, data, "Ailsa Cantika Putri, A.Md.Stat.").pilihan).toBeNull();
  });
});
