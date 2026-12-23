import { describe, expect, it } from "vitest";
import { BUTIR_PEMERIKSAAN } from "@/lib/alur/checklist";
import { daftarPelaksana } from "@/lib/alur/lacak";
import type { DataAruna, Pengguna } from "@/lib/alur/tipe";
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

const kelengkapanLengkap = {
  st: "ada",
  spd: "ada",
  laporan: "ada",
  dokumentasi: "ada",
  transportasi: "ada",
  penginapan: "ada",
  riil: "na",
  kuitansi: "ada",
} as const;

const inputSerahTerima = (pelaksana: string) => ({
  pelaksana,
  kegiatan: "Seruti Triwulan IV 2026",
  nomorST: "145/ST/XII/2026",
  tujuan: "Konda",
  mulai: "2026-12-07",
  selesai: "2026-12-09",
  penyerah: "",
  kelengkapan: { ...kelengkapanLengkap },
});

describe("alur berkas dari serah terima sampai selesai", () => {
  it("SPJ milik PPK sendiri bisa diterima, diperiksa, dan diselesaikan", () => {
    let data = buatDataAwal();
    const wahyu = pengguna(data, "wahyu").nama;
    expect(daftarPelaksana(data).map((p) => p.nama)).toContain(wahyu);

    const terima = jalankan(data, "dewi", {
      jenis: "serahTerima",
      hasil: "terima",
      input: inputSerahTerima(wahyu),
    });
    data = terima.data;
    const id = terima.idBerkas!;
    expect(data.berkas.find((b) => b.id === id)!.status).toBe("diterima");

    // Harry bukan PPK, jadi tidak bisa memulai pemeriksaan.
    ditolak(data, "harry", { jenis: "berkas", id, aksi: "periksa" });
    data = jalankan(data, "wahyu", { jenis: "berkas", id, aksi: "periksa" }).data;

    // Belum semua butir diisi: tombol lengkap belum aktif.
    ditolak(data, "wahyu", { jenis: "berkas", id, aksi: "lengkap" });
    for (const { kode } of BUTIR_PEMERIKSAAN) {
      data = jalankan(data, "wahyu", { jenis: "isiPemeriksaan", id, kode, nilai: "sesuai" }).data;
    }
    data = jalankan(data, "wahyu", { jenis: "berkas", id, aksi: "lengkap" }).data;
    data = jalankan(data, "harry", { jenis: "berkas", id, aksi: "bayar" }).data;

    // Hanya Bendahara yang menyatakan selesai.
    ditolak(data, "harry", { jenis: "berkas", id, aksi: "selesai" });
    ditolak(data, "wahyu", { jenis: "berkas", id, aksi: "selesai" });
    data = jalankan(data, "ikhsan", { jenis: "berkas", id, aksi: "selesai" }).data;

    const akhir = data.berkas.find((b) => b.id === id)!;
    expect(akhir.status).toBe("selesai");
    expect(akhir.riwayat.map((e) => e.jenis)).toEqual([
      "diterima",
      "diperiksa",
      "lengkap",
      "bayar",
      "selesai",
    ]);
  });

  it("pengembalian PPK lalu serah ulang menyimpan catatan sebelumnya", () => {
    let data = buatDataAwal();
    const id = jalankan(data, "harry", {
      jenis: "serahTerima",
      hasil: "terima",
      input: inputSerahTerima(pengguna(data, "harry").nama),
    });
    data = id.data;
    const idBerkas = id.idBerkas!;
    data = jalankan(data, "wahyu", { jenis: "berkas", id: idBerkas, aksi: "periksa" }).data;
    data = jalankan(data, "wahyu", {
      jenis: "isiPemeriksaan",
      id: idBerkas,
      kode: "kuitansi",
      nilai: "perbaikan",
      catatan: "Uang harian salah hitung",
    }).data;
    data = jalankan(data, "wahyu", { jenis: "berkas", id: idBerkas, aksi: "kembalikan" }).data;

    let b = data.berkas.find((x) => x.id === idBerkas)!;
    expect(b.status).toBe("dikembalikan");
    expect(b.riwayat.at(-1)!.butir).toEqual([{ kode: "kuitansi", catatan: "Uang harian salah hitung" }]);

    // Pimpinan hanya melihat.
    ditolak(data, "cynthia", { jenis: "berkas", id: idBerkas, aksi: "terimaUlang" });
    data = jalankan(data, "dewi", { jenis: "berkas", id: idBerkas, aksi: "terimaUlang" }).data;
    b = data.berkas.find((x) => x.id === idBerkas)!;
    expect(b.status).toBe("ulang");
    expect(b.pemeriksaan.kuitansi).toEqual({
      nilai: null,
      catatanSebelumnya: "Uang harian salah hitung",
    });
  });

  it("berkas belum lengkap tetap tercatat lalu dikembalikan saat penerimaan", () => {
    const data = buatDataAwal();
    const hasil = jalankan(data, "dewi", {
      jenis: "serahTerima",
      hasil: "kembalikan",
      input: {
        ...inputSerahTerima(pengguna(data, "adi").nama),
        kelengkapan: { ...kelengkapanLengkap, dokumentasi: "tidak" },
      },
    });
    const b = hasil.data.berkas.find((x) => x.id === hasil.idBerkas)!;
    expect(b.status).toBe("dikembalikan");
    expect(b.riwayat[0]).toMatchObject({
      tahap: "penerimaan",
      butir: [{ kode: "dokumentasi", catatan: "Belum dilampirkan" }],
    });
  });

  it("serah terima butuh menu Serah Terima", () => {
    const data = buatDataAwal();
    expect(
      ditolak(data, "cynthia", {
        jenis: "serahTerima",
        hasil: "terima",
        input: inputSerahTerima(pengguna(data, "adi").nama),
      }),
    ).toMatch(/Serah Terima/);
  });

  it("catatan pengendalian hanya untuk Kasubbag", () => {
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

  it("PPK dan Bendahara masing-masing satu orang dan tidak boleh sama", () => {
    let data = buatDataAwal();
    expect(ditolak(data, "ailsa", { jenis: "tunjuk", jabatan: "ppk", id: "ikhsan" })).toMatch(
      /tidak boleh orang yang sama/,
    );
    expect(ditolak(data, "ailsa", { jenis: "tunjuk", jabatan: "ppk", id: "dewi" })).toMatch(
      /Pengelola keuangan/,
    );
    data = jalankan(data, "ailsa", { jenis: "tunjuk", jabatan: "ppk", id: "harry" }).data;
    expect(data.pengguna.filter((u) => u.ppk).map((u) => u.id)).toEqual(["harry"]);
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
    const data = jalankan(buatDataAwal(), "ailsa", {
      jenis: "ubahRole",
      id: "wahyu",
      role: "pelaksana",
    }).data;
    expect(pengguna(data, "wahyu")).toMatchObject({ role: "pelaksana", tim: "Umum" });
    expect(pengguna(data, "wahyu").ppk).toBeUndefined();
  });

  it("role akun sendiri tidak bisa diubah", () => {
    expect(ditolak(buatDataAwal(), "ailsa", { jenis: "ubahRole", id: "ailsa", role: "pj" })).toMatch(
      /sedang dipakai/,
    );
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
    data = jalankan(data, "ailsa", { jenis: "ubahAkses", role: "pj", menu: "register", boleh: true }).data;
    expect(data.hakAkses.pj).toContain("register");
    data = jalankan(data, "ailsa", { jenis: "ubahAkses", role: "pj", menu: "register", boleh: false }).data;
    expect(data.hakAkses.pj).not.toContain("register");
  });
});
