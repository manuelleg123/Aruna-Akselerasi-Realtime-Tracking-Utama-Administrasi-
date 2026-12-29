import { describe, expect, it } from "vitest";
import { buatDataAwal } from "@/lib/data/dummy";
import { menuDiizinkan, HAK_AKSES_BAWAAN } from "./akses";
import { pemeriksaanKosong } from "./checklist";
import { panelAksi } from "./aksi";
import { tampilanLacak, SEMUA_ANGGOTA } from "./lacak";
import { infoBerkas, perluPerhatian, ringkasDashboard } from "./ringkasan";
import { catatanPPSPMTerbuka, LABEL_STATUS, langkahTercapai, posisiBerkas } from "./status";
import { kunjunganTahap, lamaProsesPerTahap } from "./tahap";
import { KODE_STATUS, type Berkas, type KodeStatus, type Tahap } from "./tipe";
import { batasPemasukan, hariTerlambat, tanggalWIT } from "./waktu";

const data = buatDataAwal();
const pengguna = (id: string) => data.pengguna.find((u) => u.id === id)!;
const contoh = data.berkas[0];

/** Hari kerja Desember 2026 (Senin 7 sampai Senin 14), jam 09.00 WIT. */
const HARI = {
  sen7: "2026-12-07T09:00:00+09:00",
  sel8: "2026-12-08T09:00:00+09:00",
  rab9: "2026-12-09T09:00:00+09:00",
  kam10: "2026-12-10T09:00:00+09:00",
  jum11: "2026-12-11T09:00:00+09:00",
  sen14: "2026-12-14T09:00:00+09:00",
};

type Langkah = [KodeStatus, string, Tahap?];

let urut = 0;

/** Berkas dengan riwayat tertentu; status = entri terakhir. Id unik per berkas. */
function berkasDari(langkah: Langkah[], ubah: Partial<Berkas> = {}): Berkas {
  return {
    ...contoh,
    id: `UJI-${++urut}`,
    status: langkah[langkah.length - 1][0],
    riwayat: langkah.map(([jenis, waktu, tahap]) => ({
      jenis,
      waktu,
      oleh: "x",
      ...(tahap && { tahap }),
    })),
    ...ubah,
  };
}

/** Berkas yang baru saja berpindah ke `status` (riwayat dua entri). */
const berkasDengan = (status: KodeStatus, waktu = HARI.sen7, tahap?: Tahap) =>
  berkasDari([
    ["diterima", "2026-12-01T09:00:00+09:00"],
    [status, waktu, tahap],
  ]);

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

describe("batas per tahap dan perlu perhatian", () => {
  it("Tim Administrasi: lebih dari 2 hari kerja", () => {
    const b = berkasDari([["diterima", HARI.sen7]]);
    expect(perluPerhatian(b, HARI.rab9)).toBeNull();
    expect(perluPerhatian(b, HARI.kam10)).toBe("Di Tim Administrasi 3 hari kerja, belum diperiksa");
  });

  it("PPK: lebih dari 5 hari kerja", () => {
    const b = berkasDari([
      ["diterima", "2026-12-01T09:00:00+09:00"],
      ["diteruskan_ppk", HARI.sen7],
      ["diperiksa_ppk", HARI.sel8],
    ]);
    expect(perluPerhatian(b, HARI.sen14)).toBeNull();
    expect(perluPerhatian(b, "2026-12-15T09:00:00+09:00")).toBe(
      "Di PPK 6 hari kerja, sedang diperiksa",
    );
  });

  it("PPSPM: dihitung sejak masuk tahap, bukan sejak tombol terima", () => {
    // Diteruskan Senin, baru diterima PPSPM Selasa (hari ke-2).
    const b = berkasDari([
      ["diterima", "2026-12-01T09:00:00+09:00"],
      ["diteruskan_ppspm", HARI.sen7],
      ["penerbitan_spm", HARI.sel8],
    ]);
    expect(perluPerhatian(b, HARI.rab9)).toBeNull();
    // Hari ke-3 sejak masuk PPSPM: tetap muncul walaupun baru 2 hari sejak diterima.
    expect(perluPerhatian(b, HARI.kam10)).toBe("Di PPSPM 3 hari kerja, penerbitan SPM");
    expect(perluPerhatian(berkasDengan("diteruskan_ppspm"), HARI.kam10)).toBe(
      "Di PPSPM 3 hari kerja, belum diterima",
    );
  });

  it("Bendahara: lebih dari 5 hari kerja", () => {
    const b = berkasDengan("diteruskan_bendahara");
    expect(perluPerhatian(b, HARI.sen14)).toBeNull();
    expect(perluPerhatian(b, "2026-12-15T09:00:00+09:00")).toBe(
      "Di Bendahara 6 hari kerja, belum diterima",
    );
  });

  it("Pelaksana: lebih dari 3 hari kerja belum diserahkan ulang", () => {
    const b = berkasDengan("dikembalikan", HARI.sen7, "ppk");
    expect(perluPerhatian(b, HARI.kam10)).toBeNull();
    expect(perluPerhatian(b, HARI.jum11)).toBe("Belum diserahkan ulang 4 hari kerja");
  });

  it("berkas Selesai tidak pernah perlu perhatian", () => {
    expect(
      perluPerhatian(berkasDengan("selesai", "2026-11-01T09:00:00+09:00"), HARI.sen14),
    ).toBeNull();
  });
});

describe("status dan langkah", () => {
  it("setiap status punya label, dan label lama tidak dipakai lagi", () => {
    const label = KODE_STATUS.map((s) => LABEL_STATUS[s]);
    expect(label).toHaveLength(11);
    expect(label).not.toContain("Lengkap");
    expect(label).not.toContain("Diproses pembayaran");
  });

  it("berkas dikembalikan berhenti di langkah tahap yang mengembalikannya", () => {
    expect(langkahTercapai(berkasDengan("dikembalikan", HARI.sen7, "penerimaan"))).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(langkahTercapai(berkasDengan("dikembalikan", HARI.sen7, "ppk"))).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(langkahTercapai(berkasDengan("dikembalikan", HARI.sen7, "ppspm"))).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
    expect(langkahTercapai(berkasDengan("proses_pembayaran"))).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it("posisi berkas mengikuti status", () => {
    expect(posisiBerkas({ ...contoh, status: "diperiksa" })).toBe("Tim Administrasi");
    expect(posisiBerkas({ ...contoh, status: "dikembalikan" })).toBe("Pelaksana");
    expect(posisiBerkas({ ...contoh, status: "diteruskan_ppspm" })).toBe("PPSPM, belum diterima");
    expect(posisiBerkas({ ...contoh, status: "proses_pembayaran" })).toBe("Bendahara");
  });

  it("catatan PPSPM tampil di atas checklist PPK sampai berkas lolos PPK lagi", () => {
    const kembali = berkasDari([
      ["diterima", HARI.sen7],
      ["penerbitan_spm", HARI.sel8],
      ["dikembalikan", HARI.rab9, "ppspm"],
      ["ulang", HARI.kam10],
      ["diperiksa_ppk", HARI.jum11],
    ]);
    kembali.riwayat[2].keterangan = "Kode akun salah";
    expect(catatanPPSPMTerbuka(kembali)).toBe("Kode akun salah");
    const lolos = {
      ...kembali,
      status: "diteruskan_ppspm" as const,
      riwayat: [
        ...kembali.riwayat,
        { jenis: "diteruskan_ppspm" as const, waktu: HARI.sen14, oleh: "x" },
      ],
    };
    expect(catatanPPSPMTerbuka(lolos)).toBeNull();
  });
});

describe("tombol yang tampil", () => {
  const jenis = (id: string, b: Berkas) => panelAksi(pengguna(id), b).tombol.map((t) => t.jenis);

  it("Tim Administrasi (Pengelola keuangan dan Kasubbag) memeriksa kelengkapan", () => {
    for (const id of ["harry", "dewi", "wahyu", "ikhsan"]) {
      expect(jenis(id, berkasDengan("diterima"))).toEqual(["periksaKelengkapan"]);
      expect(jenis(id, berkasDengan("ulang"))).toEqual(["periksaKelengkapan"]);
      expect(jenis(id, berkasDengan("dikembalikan", HARI.sen7, "ppspm"))).toEqual(["terimaUlang"]);
    }
  });

  it("serah ulang hanya bisa lanjut ke pemeriksaan kelengkapan, dari tahap mana pun dikembalikan", () => {
    expect(jenis("wahyu", berkasDengan("ulang"))).toEqual(["periksaKelengkapan"]);
  });

  it("setiap pejabat hanya di tahapnya", () => {
    expect(jenis("wahyu", berkasDengan("diteruskan_ppk"))).toEqual(["terimaPPK"]);
    expect(jenis("harry", berkasDengan("diteruskan_ppk"))).toEqual([]);
    expect(jenis("harry", berkasDengan("diteruskan_ppspm"))).toEqual(["terimaPPSPM"]);
    expect(jenis("wahyu", berkasDengan("diteruskan_ppspm"))).toEqual([]);
    expect(jenis("harry", berkasDengan("penerbitan_spm"))).toEqual([
      "teruskanBendahara",
      "kembalikanPPSPM",
    ]);
    expect(jenis("ikhsan", berkasDengan("diteruskan_bendahara"))).toEqual(["terimaBendahara"]);
    expect(jenis("ikhsan", berkasDengan("proses_pembayaran"))).toEqual(["selesai"]);
    expect(jenis("harry", berkasDengan("proses_pembayaran"))).toEqual([]);
  });

  it("yang tidak berhak melihat keterangan, bukan tombol", () => {
    const p = panelAksi(pengguna("wahyu"), berkasDengan("diteruskan_ppspm"));
    expect(p.tombol).toEqual([]);
    expect(p.keterangan).toBe("Menunggu diterima oleh PPSPM.");
  });

  it("Pimpinan, PJ, pelaksana, dan admin ber-role pelaksana hanya melihat; Pimpinan boleh menulis catatan pengendalian", () => {
    for (const id of ["cynthia", "cahyani", "adi", "ailsa"]) {
      for (const s of KODE_STATUS) {
        const p = panelAksi(pengguna(id), berkasDengan(s, HARI.sen7, "ppk"));
        expect(p.tombol).toEqual([]);
        expect(p.ubahKelengkapan || p.ubahPemeriksaan || p.catatanPPSPM).toBe(false);
        // Keputusan desain nomor 11: Kepala BPS dan Kasubbag menulis catatan pengendalian.
        expect(p.catatanPengendalian).toBe(id === "cynthia");
      }
    }
  });

  it("checklist hanya bisa diisi di statusnya", () => {
    expect(panelAksi(pengguna("harry"), berkasDengan("diperiksa")).ubahKelengkapan).toBe(true);
    expect(panelAksi(pengguna("harry"), berkasDengan("diterima")).ubahKelengkapan).toBe(false);
    expect(panelAksi(pengguna("wahyu"), berkasDengan("diperiksa_ppk")).ubahPemeriksaan).toBe(true);
    expect(panelAksi(pengguna("harry"), berkasDengan("penerbitan_spm")).catatanPPSPM).toBe(true);
  });

  it("tombol hasil pemeriksaan PPK aktif sesuai checklist", () => {
    const diperiksa = { ...berkasDengan("diperiksa_ppk"), pemeriksaan: pemeriksaanKosong() };
    expect(panelAksi(pengguna("wahyu"), diperiksa).tombol.every((t) => !t.aktif)).toBe(true);
    const semuaSesuai = Object.fromEntries(
      Object.keys(diperiksa.pemeriksaan).map((k) => [k, { nilai: "sesuai" }]),
    ) as Berkas["pemeriksaan"];
    const p = panelAksi(pengguna("wahyu"), { ...diperiksa, pemeriksaan: semuaSesuai });
    expect(p.tombol.find((t) => t.jenis === "teruskanPPSPM")?.aktif).toBe(true);
    expect(p.tombol.find((t) => t.jenis === "kembalikanPPK")?.aktif).toBe(false);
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
      "referensi",
      "admin",
    ]);
    expect(menuDiizinkan({ role: "pengelola", admin: true }, HAK_AKSES_BAWAAN)).toEqual([
      "dashboard",
      "register",
      "serah-terima",
      "lacak",
      "referensi",
      "admin",
    ]);
  });

  it("Lacak SPJ tetap terbuka walaupun tidak tercentang", () => {
    expect(menuDiizinkan({ role: "pelaksana" }, { ...HAK_AKSES_BAWAAN, pelaksana: [] })).toEqual([
      "lacak",
    ]);
  });
});

describe("hitungan dashboard", () => {
  const lolosLangsung: Langkah[] = [
    ["diterima", HARI.sen7],
    ["diperiksa", HARI.sen7],
    ["diteruskan_ppk", HARI.sel8],
    ["diperiksa_ppk", HARI.rab9],
    ["diteruskan_ppspm", HARI.kam10],
  ];

  it("lolos pemeriksaan PPK pertama: hasil PPK pertama adalah diteruskan ke PPSPM", () => {
    expect(infoBerkas(berkasDari(lolosLangsung)).lolosPertama).toBe(true);
    // Dikembalikan PPK dulu: tidak lolos pertama walaupun kemudian lolos.
    const kembaliPPK = berkasDari([
      ...lolosLangsung.slice(0, 4),
      ["dikembalikan", HARI.rab9, "ppk"],
      ["ulang", HARI.kam10],
      ["diperiksa", HARI.kam10],
      ["diteruskan_ppk", HARI.kam10],
      ["diperiksa_ppk", HARI.jum11],
      ["diteruskan_ppspm", HARI.sen14],
    ]);
    expect(infoBerkas(kembaliPPK).lolosPertama).toBe(false);
    // Pengembalian saat pemeriksaan kelengkapan atau oleh PPSPM bukan hasil PPK.
    const kembaliAdm = berkasDari([
      ["diterima", HARI.sen7],
      ["dikembalikan", HARI.sen7, "penerimaan"],
      ["ulang", HARI.sel8],
      ...lolosLangsung.slice(2),
    ]);
    expect(infoBerkas(kembaliAdm).lolosPertama).toBe(true);
    expect(infoBerkas(berkasDari(lolosLangsung.slice(0, 4))).lolosPertama).toBeNull();
  });

  it("berkas lengkap saat diserahkan: hasil pemeriksaan kelengkapan pertama", () => {
    const belum = berkasDari([["diterima", HARI.sen7]]);
    const lengkap = berkasDari(lolosLangsung);
    const kurang = berkasDari([
      ["diterima", HARI.sen7],
      ["diperiksa", HARI.sen7],
      ["dikembalikan", HARI.sen7, "penerimaan"],
      ["ulang", HARI.sel8],
      ["diperiksa", HARI.sel8],
      ["diteruskan_ppk", HARI.sel8],
    ]);
    expect(infoBerkas(belum).lengkapSaatDiserahkan).toBeNull();
    expect(infoBerkas(lengkap).lengkapSaatDiserahkan).toBe(true);
    expect(infoBerkas(kurang).lengkapSaatDiserahkan).toBe(false);

    const r = ringkasDashboard([belum, lengkap, kurang], HARI.sen14);
    // Berkas yang belum punya hasil tidak dihitung.
    expect(r.lengkapSaatDiserahkan).toEqual({ jumlah: 1, dari: 2 });
  });

  it("rata-rata lama penyelesaian diukur sampai lolos PPK, berjalan = selain Selesai", () => {
    const b = berkasDari(lolosLangsung);
    expect(infoBerkas(b).lamaPenyelesaian).toBe(3);
    const r = ringkasDashboard([b, berkasDengan("selesai")], HARI.sen14);
    expect(r.berkasBerjalan).toBe(1);
    expect(r.rataLamaPenyelesaian.nilai).toBe(3);
  });

  it("data contoh: per status lengkap 11 status, setiap status ada berkasnya", () => {
    const r = ringkasDashboard(data.berkas, HARI.sen14);
    expect(r.perStatus.map((s) => s.status)).toEqual([...KODE_STATUS]);
    expect(r.perStatus.every((s) => s.jumlah > 0)).toBe(true);
    expect(r.perStatus.reduce((a, s) => a + s.jumlah, 0)).toBe(r.totalBerkas);
    expect(r.totalBerkas).toBeGreaterThanOrEqual(50);
  });

  it("data contoh: pengembalian dari ketiga tahap, termasuk dari PPSPM yang lalu Selesai", () => {
    const tahap = new Set(data.berkas.flatMap((b) => b.riwayat.map((e) => e.tahap)));
    expect(tahap).toEqual(new Set([undefined, "penerimaan", "ppk", "ppspm"]));
    expect(
      data.berkas.some((b) => b.status === "selesai" && b.riwayat.some((e) => e.tahap === "ppspm")),
    ).toBe(true);
  });
});

describe("lama proses per tahap", () => {
  const dua = berkasDari([
    ["diterima", HARI.sen7],
    ["diperiksa", HARI.sen7],
    ["dikembalikan", HARI.sel8, "penerimaan"],
    ["ulang", HARI.jum11],
    ["diperiksa", HARI.jum11],
    ["diteruskan_ppk", HARI.sen14],
    ["diperiksa_ppk", HARI.sen14],
  ]);

  it("berkas yang dua kali masuk ke tahap yang sama dihitung dua kunjungan", () => {
    expect(kunjunganTahap(dua).map((k) => k.tahap)).toEqual(["admin", "pelaksana", "admin", "ppk"]);
    const lama = lamaProsesPerTahap([dua]);
    expect(lama.map((l) => l.label)).toEqual([
      "Tim Administrasi",
      "PPK",
      "PPSPM",
      "Bendahara",
      "Pelaksana (perbaikan)",
    ]);
    expect(lama[0]).toMatchObject({ rata: 1, kunjungan: 2, batas: 2 });
    expect(lama[4]).toMatchObject({ rata: 3, kunjungan: 1 });
  });

  it("kunjungan yang masih berjalan tidak dirata-rata", () => {
    const lama = lamaProsesPerTahap([dua]);
    expect(lama[1]).toMatchObject({ rata: null, kunjungan: 0, batas: 5 });
  });
});

describe("lacak SPJ", () => {
  it("pelaksana melihat SPJ sendiri tanpa yang Selesai", () => {
    const t = tampilanLacak(pengguna("adi"), data, null);
    expect(t.pilihan).toBeNull();
    expect(t.berkas.length).toBeGreaterThan(0);
    expect(
      t.berkas.every((b) => b.pelaksana === pengguna("adi").nama && b.status !== "selesai"),
    ).toBe(true);
  });

  it("PJ melihat SPJ timnya termasuk Selesai, dan hanya bisa memilih anggota tim", () => {
    const cahyani = pengguna("cahyani");
    const t = tampilanLacak(cahyani, data, null);
    expect(t.nilaiTerpilih).toBe(SEMUA_ANGGOTA);
    expect(t.berkas.every((b) => b.tim === "Sosial" || b.pelaksana === cahyani.nama)).toBe(true);
    const nilai = t.pilihan!.map((p) => p.nilai);
    expect(nilai).toContain(pengguna("ailsa").nama);
    expect(nilai).not.toContain(pengguna("adi").nama);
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
