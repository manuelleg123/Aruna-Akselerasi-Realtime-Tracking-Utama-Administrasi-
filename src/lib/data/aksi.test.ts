import { describe, expect, it } from "vitest";
import type { JenisAksiBerkas } from "@/lib/alur/aksi";
import { BUTIR_KELENGKAPAN, BUTIR_PEMERIKSAAN } from "@/lib/alur/checklist";
import { daftarPelaksana } from "@/lib/alur/lacak";
import type { DataAruna, KodeStatus, Pengguna } from "@/lib/alur/tipe";
import { jalankanAksi, type Aksi } from "./aksi";
import { buatDataAwal } from "./dummy";

const WAKTU = "2026-12-12T10:00:00+09:00";

function pengguna(data: DataAruna, id: string): Pengguna {
  return data.pengguna.find((u) => u.id === id)!;
}

/** Menjalankan aksi sebagai pengguna `id`, gagal bila aksi ditolak. */
function jalankan(data: DataAruna, id: string, aksi: Aksi) {
  const hasil = jalankanAksi(data, aksi, { oleh: pengguna(data, id), waktu: WAKTU });
  if (!hasil.ok) throw new Error(hasil.pesan);
  return hasil;
}

function ditolak(data: DataAruna, id: string, aksi: Aksi): string {
  const hasil = jalankanAksi(data, aksi, { oleh: pengguna(data, id), waktu: WAKTU });
  if (hasil.ok) throw new Error("Aksi seharusnya ditolak");
  return hasil.pesan;
}

const inputSerahTerima = (pelaksana: string) => ({
  pelaksana,
  kegiatan: "Seruti Triwulan IV 2026",
  nomorST: "145/ST/XII/2026",
  tujuan: "Konda",
  mulai: "2026-12-07",
  selesai: "2026-12-09",
  penyerah: "",
});

const cari = (data: DataAruna, id: string) => data.berkas.find((b) => b.id === id)!;

/** Isi semua butir kelengkapan, `tidak` untuk butir tertentu. */
function isiKelengkapan(data: DataAruna, oleh: string, id: string, tidak: string[] = []) {
  for (const { kode } of BUTIR_KELENGKAPAN) {
    const nilai = tidak.includes(kode) ? "tidak" : kode === "riil" ? "na" : "ada";
    data = jalankan(data, oleh, { jenis: "isiKelengkapan", id, kode, nilai }).data;
  }
  return data;
}

/** Isi semua butir pemeriksaan PPK, `perbaikan` untuk butir tertentu. */
function isiPemeriksaan(data: DataAruna, id: string, perbaikan: string[] = []) {
  for (const { kode } of BUTIR_PEMERIKSAAN) {
    const nilai = perbaikan.includes(kode) ? "perbaikan" : "sesuai";
    data = jalankan(data, "wahyu", {
      jenis: "isiPemeriksaan",
      id,
      kode,
      nilai,
      ...(nilai === "perbaikan" && { catatan: "Perlu diperbaiki" }),
    }).data;
  }
  return data;
}

const aksiBerkas = (id: string, aksi: JenisAksiBerkas, catatan?: string): Aksi => ({
  jenis: "berkas",
  id,
  aksi,
  ...(catatan !== undefined && { catatan }),
});

/** Berkas baru diterima Tim Administrasi, untuk diuji. */
function berkasBaru(pelaksana = "adi") {
  const data = buatDataAwal();
  const hasil = jalankan(data, "dewi", {
    jenis: "serahTerima",
    input: inputSerahTerima(pengguna(data, pelaksana).nama),
  });
  return { data: hasil.data, id: hasil.idBerkas! };
}

/**
 * Membawa berkas baru sampai `status` lewat jalur normal (tanpa pengembalian),
 * dengan checklist sudah terisi sesuai kebutuhan tombol berikutnya.
 */
function sampai(status: KodeStatus, opsi: { kurang?: boolean; perbaikan?: boolean } = {}) {
  const mula = berkasBaru();
  const id = mula.id;
  let data = mula.data;
  const langkah: [KodeStatus, string, JenisAksiBerkas, () => void][] = [
    ["diperiksa", "harry", "periksaKelengkapan", () => {}],
    ["diteruskan_ppk", "harry", "teruskanPPK", () => (data = isiKelengkapan(data, "harry", id))],
    ["diperiksa_ppk", "wahyu", "terimaPPK", () => {}],
    ["diteruskan_ppspm", "wahyu", "teruskanPPSPM", () => (data = isiPemeriksaan(data, id))],
    ["penerbitan_spm", "harry", "terimaPPSPM", () => {}],
    ["diteruskan_bendahara", "harry", "teruskanBendahara", () => {}],
    ["proses_pembayaran", "ikhsan", "terimaBendahara", () => {}],
    ["selesai", "ikhsan", "selesai", () => {}],
  ];
  for (const [hasil, oleh, aksi, siapkan] of langkah) {
    if (cari(data, id).status === status) break;
    siapkan();
    data = jalankan(data, oleh, aksiBerkas(id, aksi)).data;
    expect(cari(data, id).status).toBe(hasil);
  }
  if (status === "diperiksa")
    data = isiKelengkapan(data, "harry", id, opsi.kurang ? ["laporan"] : []);
  if (status === "diperiksa_ppk")
    data = isiPemeriksaan(data, id, opsi.perbaikan ? ["kuitansi"] : []);
  return { data, id };
}

/** Berkas yang dikembalikan dari `tahap`. */
function dikembalikan(tahap: "penerimaan" | "ppk" | "ppspm") {
  if (tahap === "penerimaan") {
    const { data, id } = sampai("diperiksa", { kurang: true });
    return { data: jalankan(data, "harry", aksiBerkas(id, "kembalikanKelengkapan")).data, id };
  }
  if (tahap === "ppk") {
    const { data, id } = sampai("diperiksa_ppk", { perbaikan: true });
    return { data: jalankan(data, "wahyu", aksiBerkas(id, "kembalikanPPK")).data, id };
  }
  const { data, id } = sampai("penerbitan_spm");
  return {
    data: jalankan(data, "harry", aksiBerkas(id, "kembalikanPPSPM", "Kode akun salah")).data,
    id,
  };
}

/** Satu baris tabel "Perpindahan status" di issue #11. */
type Baris = {
  dari: KodeStatus;
  aksi: JenisAksiBerkas;
  ke: KodeStatus;
  boleh: string;
  tidakBoleh: string[];
  siapkan: () => { data: DataAruna; id: string };
  catatan?: string;
};

const TABEL: Baris[] = [
  {
    dari: "diterima",
    aksi: "periksaKelengkapan",
    ke: "diperiksa",
    boleh: "dewi",
    tidakBoleh: ["cynthia", "adi", "ailsa"],
    siapkan: () => berkasBaru(),
  },
  {
    dari: "ulang",
    aksi: "periksaKelengkapan",
    ke: "diperiksa",
    boleh: "harry",
    tidakBoleh: ["cahyani"],
    siapkan: () => {
      const k = dikembalikan("ppk");
      return { data: jalankan(k.data, "dewi", aksiBerkas(k.id, "terimaUlang")).data, id: k.id };
    },
  },
  {
    dari: "diperiksa",
    aksi: "teruskanPPK",
    ke: "diteruskan_ppk",
    boleh: "wahyu",
    tidakBoleh: ["cynthia"],
    siapkan: () => sampai("diperiksa"),
  },
  {
    dari: "diperiksa",
    aksi: "kembalikanKelengkapan",
    ke: "dikembalikan",
    boleh: "dewi",
    tidakBoleh: ["adi"],
    siapkan: () => sampai("diperiksa", { kurang: true }),
  },
  {
    dari: "dikembalikan",
    aksi: "terimaUlang",
    ke: "ulang",
    boleh: "ikhsan",
    tidakBoleh: ["ailsa", "cynthia"],
    siapkan: () => dikembalikan("penerimaan"),
  },
  {
    dari: "diteruskan_ppk",
    aksi: "terimaPPK",
    ke: "diperiksa_ppk",
    boleh: "wahyu",
    tidakBoleh: ["harry", "dewi"],
    siapkan: () => sampai("diteruskan_ppk"),
  },
  {
    dari: "diperiksa_ppk",
    aksi: "teruskanPPSPM",
    ke: "diteruskan_ppspm",
    boleh: "wahyu",
    tidakBoleh: ["harry"],
    siapkan: () => sampai("diperiksa_ppk"),
  },
  {
    dari: "diperiksa_ppk",
    aksi: "kembalikanPPK",
    ke: "dikembalikan",
    boleh: "wahyu",
    tidakBoleh: ["dewi"],
    siapkan: () => sampai("diperiksa_ppk", { perbaikan: true }),
  },
  {
    dari: "diteruskan_ppspm",
    aksi: "terimaPPSPM",
    ke: "penerbitan_spm",
    boleh: "harry",
    tidakBoleh: ["wahyu", "ikhsan"],
    siapkan: () => sampai("diteruskan_ppspm"),
  },
  {
    dari: "penerbitan_spm",
    aksi: "teruskanBendahara",
    ke: "diteruskan_bendahara",
    boleh: "harry",
    tidakBoleh: ["ikhsan"],
    siapkan: () => sampai("penerbitan_spm"),
  },
  {
    dari: "penerbitan_spm",
    aksi: "kembalikanPPSPM",
    ke: "dikembalikan",
    boleh: "harry",
    tidakBoleh: ["wahyu"],
    siapkan: () => sampai("penerbitan_spm"),
    catatan: "Kode akun salah",
  },
  {
    dari: "diteruskan_bendahara",
    aksi: "terimaBendahara",
    ke: "proses_pembayaran",
    boleh: "ikhsan",
    tidakBoleh: ["harry"],
    siapkan: () => sampai("diteruskan_bendahara"),
  },
  {
    dari: "proses_pembayaran",
    aksi: "selesai",
    ke: "selesai",
    boleh: "ikhsan",
    tidakBoleh: ["harry", "wahyu"],
    siapkan: () => sampai("proses_pembayaran"),
  },
];

describe("perpindahan status (setiap baris tabel)", () => {
  it.each(TABEL)("$dari → $ke lewat $aksi oleh $boleh", (baris) => {
    const { data, id } = baris.siapkan();
    expect(cari(data, id).status).toBe(baris.dari);
    for (const lain of baris.tidakBoleh) {
      expect(ditolak(data, lain, aksiBerkas(id, baris.aksi, baris.catatan))).toMatch(
        /tidak berhak/,
      );
    }
    const hasil = jalankan(data, baris.boleh, aksiBerkas(id, baris.aksi, baris.catatan)).data;
    const b = cari(hasil, id);
    expect(b.status).toBe(baris.ke);
    expect(b.riwayat.at(-1)).toMatchObject({
      jenis: baris.ke,
      oleh: pengguna(data, baris.boleh).nama,
      waktu: WAKTU,
    });
  });

  it("tombol di status yang salah ditolak", () => {
    const { data, id } = sampai("diteruskan_ppk");
    ditolak(data, "harry", aksiBerkas(id, "periksaKelengkapan"));
    ditolak(data, "wahyu", aksiBerkas(id, "teruskanPPSPM"));
  });

  it("tombol maju belum aktif bila checklist belum terisi", () => {
    const mula = berkasBaru();
    const id = mula.id;
    let data = mula.data;
    data = jalankan(data, "harry", aksiBerkas(id, "periksaKelengkapan")).data;
    expect(ditolak(data, "harry", aksiBerkas(id, "teruskanPPK"))).toMatch(/checklist/);
    ditolak(data, "harry", aksiBerkas(id, "kembalikanKelengkapan"));
  });
});

describe("alur berkas dari serah terima sampai selesai", () => {
  it("SPJ milik PPK sendiri bisa dibawa sampai Selesai oleh empat pihak", () => {
    const mula = berkasBaru("wahyu");
    const id = mula.id;
    let data = mula.data;
    const awal = cari(data, id);
    expect(awal.status).toBe("diterima");
    expect(Object.values(awal.kelengkapan).every((n) => n === null)).toBe(true);

    data = jalankan(data, "harry", aksiBerkas(id, "periksaKelengkapan")).data;
    data = isiKelengkapan(data, "harry", id);
    data = jalankan(data, "harry", aksiBerkas(id, "teruskanPPK")).data;
    data = jalankan(data, "wahyu", aksiBerkas(id, "terimaPPK")).data;
    data = isiPemeriksaan(data, id);
    data = jalankan(data, "wahyu", aksiBerkas(id, "teruskanPPSPM")).data;
    data = jalankan(data, "harry", aksiBerkas(id, "terimaPPSPM")).data;
    data = jalankan(data, "harry", aksiBerkas(id, "teruskanBendahara")).data;
    data = jalankan(data, "ikhsan", aksiBerkas(id, "terimaBendahara")).data;
    data = jalankan(data, "ikhsan", aksiBerkas(id, "selesai")).data;

    expect(cari(data, id).riwayat.map((e) => e.jenis)).toEqual([
      "diterima",
      "diperiksa",
      "diteruskan_ppk",
      "diperiksa_ppk",
      "diteruskan_ppspm",
      "penerbitan_spm",
      "diteruskan_bendahara",
      "proses_pembayaran",
      "selesai",
    ]);
  });

  it.each(["penerimaan", "ppk", "ppspm"] as const)(
    "dikembalikan dari tahap %s: serah ulang selalu lewat pemeriksaan kelengkapan lagi",
    (tahap) => {
      const mula = dikembalikan(tahap);
      const id = mula.id;
      let data = mula.data;
      expect(cari(data, id).riwayat.at(-1)).toMatchObject({ jenis: "dikembalikan", tahap });
      data = jalankan(data, "dewi", aksiBerkas(id, "terimaUlang")).data;
      const b = cari(data, id);
      expect(b.status).toBe("ulang");
      // Dari "ulang" hanya bisa memulai pemeriksaan kelengkapan, tidak langsung ke PPK atau PPSPM.
      ditolak(data, "dewi", aksiBerkas(id, "teruskanPPK"));
      ditolak(data, "wahyu", aksiBerkas(id, "terimaPPK"));
      ditolak(data, "harry", aksiBerkas(id, "terimaPPSPM"));
      data = jalankan(data, "dewi", aksiBerkas(id, "periksaKelengkapan")).data;
      expect(cari(data, id).status).toBe("diperiksa");
    },
  );

  it("serah ulang mengosongkan butir yang kurang dan menyimpan catatan PPK sebelumnya", () => {
    const mula = dikembalikan("ppk");
    const id = mula.id;
    let data = mula.data;
    expect(cari(data, id).riwayat.at(-1)!.butir).toEqual([
      { kode: "kuitansi", catatan: "Perlu diperbaiki" },
    ]);
    data = jalankan(data, "dewi", aksiBerkas(id, "terimaUlang")).data;
    const b = cari(data, id);
    expect(b.pemeriksaan.kuitansi).toEqual({ nilai: null, catatanSebelumnya: "Perlu diperbaiki" });
    expect(b.pemeriksaan.ttd.nilai).toBe("sesuai");

    const adm = dikembalikan("penerimaan");
    const ulang = cari(jalankan(adm.data, "dewi", aksiBerkas(adm.id, "terimaUlang")).data, adm.id);
    expect(ulang.kelengkapan.laporan).toBeNull();
    expect(ulang.kelengkapan.st).toBe("ada");
  });

  it("PPSPM tidak bisa mengembalikan berkas tanpa catatan", () => {
    const { data, id } = sampai("penerbitan_spm");
    expect(ditolak(data, "harry", aksiBerkas(id, "kembalikanPPSPM"))).toMatch(/catatan/);
    expect(ditolak(data, "harry", aksiBerkas(id, "kembalikanPPSPM", "   "))).toMatch(/catatan/);
    const hasil = jalankan(data, "harry", aksiBerkas(id, "kembalikanPPSPM", "Kode akun salah"));
    expect(cari(hasil.data, id).riwayat.at(-1)).toMatchObject({
      tahap: "ppspm",
      keterangan: "Kode akun salah",
    });
  });

  it("serah terima hanya mencatat data berkas, oleh Tim Administrasi", () => {
    const data = buatDataAwal();
    const input = inputSerahTerima(pengguna(data, "adi").nama);
    expect(ditolak(data, "cynthia", { jenis: "serahTerima", input })).toMatch(/Serah Terima/);
    // PJ diberi menu Serah Terima tetap bukan Tim Administrasi.
    const dibuka = jalankan(data, "ailsa", {
      jenis: "ubahAkses",
      role: "pj",
      menu: "serah-terima",
      boleh: true,
    }).data;
    expect(ditolak(dibuka, "cahyani", { jenis: "serahTerima", input })).toMatch(/Tim Administrasi/);
    const hasil = jalankan(data, "harry", { jenis: "serahTerima", input });
    expect(cari(hasil.data, hasil.idBerkas!).riwayat).toHaveLength(1);
  });

  it("catatan pengendalian hanya untuk Kasubbag dan tidak mengubah status", () => {
    const data = buatDataAwal();
    const id = data.berkas[0].id;
    ditolak(data, "harry", { jenis: "catatan", id, teks: "Segera" });
    const hasil = jalankan(data, "dewi", { jenis: "catatan", id, teks: "Segera" });
    const b = hasil.data.berkas[0];
    expect(b.riwayat.at(-1)!.jenis).toBe("catatan");
    expect(b.status).toBe(data.berkas[0].status);
  });
});

describe("kelola pengguna", () => {
  it("hanya admin yang mengelola pengguna", () => {
    const data = buatDataAwal();
    ditolak(data, "dewi", { jenis: "ubahRole", id: "adi", role: "pj" });
  });

  it("PPK, PPSPM, dan Bendahara harus tiga orang berbeda", () => {
    let data = buatDataAwal();
    expect(data.pengguna.find((u) => u.ppspm)?.id).toBe("harry");
    for (const [jabatan, id] of [
      ["ppk", "ikhsan"],
      ["ppk", "harry"],
      ["ppspm", "wahyu"],
      ["ppspm", "ikhsan"],
      ["bendahara", "harry"],
      ["bendahara", "wahyu"],
    ] as const) {
      expect(ditolak(data, "ailsa", { jenis: "tunjuk", jabatan, id })).toMatch(
        /tiga orang berbeda/,
      );
    }
    expect(ditolak(data, "ailsa", { jenis: "tunjuk", jabatan: "ppspm", id: "dewi" })).toMatch(
      /Pengelola keuangan/,
    );
    // Setelah PPSPM dikosongkan, Harry boleh ditunjuk sebagai PPK.
    data = jalankan(data, "ailsa", { jenis: "tunjuk", jabatan: "ppspm", id: null }).data;
    data = jalankan(data, "ailsa", { jenis: "tunjuk", jabatan: "ppk", id: "harry" }).data;
    expect(data.pengguna.filter((u) => u.ppk).map((u) => u.id)).toEqual(["harry"]);
    expect(data.pengguna.some((u) => u.ppspm)).toBe(false);
  });

  it("PPSPM boleh merangkap Administrator", () => {
    const data = jalankan(buatDataAwal(), "ailsa", { jenis: "tunjukAdmin", id: "harry" }).data;
    expect(pengguna(data, "harry")).toMatchObject({ ppspm: true, admin: true });
  });

  it("Pimpinan hanya satu pengguna", () => {
    const data = buatDataAwal();
    expect(ditolak(data, "ailsa", { jenis: "ubahRole", id: "adi", role: "kepala" })).toMatch(
      /Cynthia Pinontoan/,
    );
    expect(
      ditolak(data, "ailsa", {
        jenis: "tambahPengguna",
        input: { nama: "Pimpinan Baru", jabatan: "Kepala", role: "kepala", tim: "" },
      }),
    ).toMatch(/Pimpinan saat ini/);
  });

  it("mengubah role pejabat mencabut penunjukannya", () => {
    let data = jalankan(buatDataAwal(), "ailsa", {
      jenis: "ubahRole",
      id: "wahyu",
      role: "pelaksana",
    }).data;
    expect(pengguna(data, "wahyu")).toMatchObject({ role: "pelaksana", tim: "Umum" });
    expect(pengguna(data, "wahyu").ppk).toBeUndefined();
    data = jalankan(data, "ailsa", { jenis: "ubahRole", id: "harry", role: "kasubbag" }).data;
    expect(pengguna(data, "harry").ppspm).toBeUndefined();
  });

  it("role akun sendiri tidak bisa diubah", () => {
    expect(
      ditolak(buatDataAwal(), "ailsa", { jenis: "ubahRole", id: "ailsa", role: "pj" }),
    ).toMatch(/sedang dipakai/);
  });

  it("tambah pengguna: nama unik dan tim wajib untuk pelaksana", () => {
    const data = buatDataAwal();
    ditolak(data, "ailsa", {
      jenis: "tambahPengguna",
      input: { nama: "dewi yarti, s.tr.stat.", jabatan: "X", role: "pelaksana", tim: "Umum" },
    });
    ditolak(data, "ailsa", {
      jenis: "tambahPengguna",
      input: { nama: "Yohanes Kambu", jabatan: "Pelaksana", role: "pelaksana", tim: "" },
    });
    const hasil = jalankan(data, "ailsa", {
      jenis: "tambahPengguna",
      input: { nama: "Yohanes Kambu", jabatan: "Pelaksana", role: "pelaksana", tim: "Produksi" },
    });
    expect(daftarPelaksana(hasil.data)).toContainEqual({ nama: "Yohanes Kambu", tim: "Produksi" });
  });

  it("Administrator ditunjuk paling banyak dua orang", () => {
    let data = buatDataAwal();
    // PPK boleh merangkap admin; role, tim, dan penunjukan PPK tetap.
    data = jalankan(data, "ailsa", { jenis: "tunjukAdmin", id: "wahyu" }).data;
    expect(pengguna(data, "wahyu")).toMatchObject({
      role: "pengelola",
      tim: "Umum",
      ppk: true,
      admin: true,
    });
    const pesan = ditolak(data, "ailsa", { jenis: "tunjukAdmin", id: "adi" });
    expect(pesan).toMatch(/paling banyak 2 orang/);
    expect(pesan).toMatch(/Wahyu Gayuh Rizkyanti/);
    expect(pesan).toMatch(/Ailsa Cantika Putri/);
    expect(data.pengguna.filter((u) => u.admin)).toHaveLength(2);
  });

  it("admin tidak bisa melepas dirinya sendiri", () => {
    let data = buatDataAwal();
    expect(ditolak(data, "ailsa", { jenis: "lepasAdmin", id: "ailsa" })).toMatch(/sendiri/);
    data = jalankan(data, "ailsa", { jenis: "tunjukAdmin", id: "adi" }).data;
    data = jalankan(data, "adi", { jenis: "lepasAdmin", id: "ailsa" }).data;
    expect(pengguna(data, "ailsa")).toMatchObject({ role: "pelaksana", tim: "Sosial" });
    expect(pengguna(data, "ailsa").admin).toBeUndefined();
    expect(ditolak(data, "adi", { jenis: "lepasAdmin", id: "adi" })).toMatch(/sendiri/);
  });

  it("hanya admin yang menunjuk Administrator", () => {
    const data = buatDataAwal();
    ditolak(data, "dewi", { jenis: "tunjukAdmin", id: "adi" });
    ditolak(data, "dewi", { jenis: "lepasAdmin", id: "ailsa" });
  });

  it("admin tetap pelaksana: muncul di pilihan pelaksana dan bisa diserahkan SPJ-nya", () => {
    const data = buatDataAwal();
    expect(daftarPelaksana(data)).toContainEqual({
      nama: "Ailsa Cantika Putri, A.Md.Stat.",
      tim: "Sosial",
    });
  });

  it("hak akses: Lacak terkunci, menu lain bisa dibuka dan ditutup", () => {
    let data = buatDataAwal();
    ditolak(data, "ailsa", { jenis: "ubahAkses", role: "pj", menu: "lacak", boleh: false });
    data = jalankan(data, "ailsa", {
      jenis: "ubahAkses",
      role: "pj",
      menu: "register",
      boleh: true,
    }).data;
    expect(data.hakAkses.pj).toContain("register");
    data = jalankan(data, "ailsa", {
      jenis: "ubahAkses",
      role: "pj",
      menu: "register",
      boleh: false,
    }).data;
    expect(data.hakAkses.pj).not.toContain("register");
  });
});
