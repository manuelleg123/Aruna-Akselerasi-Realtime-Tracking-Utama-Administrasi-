import { describe, expect, it } from "vitest";
import { GalatDataAwal, periksaHasilSeed, uraiDataAwal, type FileDataAwal } from "./data-awal";

// Nama rekaan. Data pegawai asli tidak boleh masuk Git.
const JUDUL_PEGAWAI = "nama,username,email,jabatan,tim,role,penunjukan,admin,aktif";
const PEGAWAI = [
  '"Andi Rekaan, SE",andi.rekaan,andi.rekaan@contoh.go.id,PPK,Umum,pengelola,ppk,false,true',
  "Bunga Rekaan,bunga.rekaan,bunga.rekaan@contoh.go.id,PPSPM,Umum,pengelola,ppspm,false,true",
  "Citra Rekaan,citra-pppk,citra-pppk@contoh.go.id,Bendahara,Umum,pengelola,bendahara,false,true",
  "Dodi Rekaan,dodi.rekaan,dodi.rekaan@contoh.go.id,Kepala,,kepala,,false,true",
  "Eka Rekaan,eka.rekaan,eka.rekaan@contoh.go.id,Pelaksana,Sosial,pelaksana,,true,true",
  "Fajar Tanpa Akun,,,,Sosial,pelaksana,,false,true",
];

function berkas(ubah: Partial<Record<FileDataAwal, string>> = {}): Record<FileDataAwal, string> {
  return {
    "tim.csv": "nama,aktif\nSosial,true\nUmum,true\n",
    "kegiatan.csv": "nama,aktif\nSurvei A,true\nSurvei B,false\n",
    "tujuan.csv": "nama,aktif\nDistrik A,true\n",
    "pegawai.csv": [JUDUL_PEGAWAI, ...PEGAWAI].join("\n"),
    "hari_libur.csv": "tanggal,keterangan,jenis\n2026-12-25,Natal,nasional\n2026-12-24,Natal,cuti_bersama\n",
    "batas_waktu.csv":
      "kode,hari_kerja\npemasukan,5\nadmin,2\nppk,5\nppspm,2\nbendahara,5\npelaksana,3\n",
    "hak_akses_menu.csv": "role,menu\npengelola,serah_terima\npelaksana,lacak\n",
    ...ubah,
  };
}

function pegawai(...baris: string[]) {
  return { "pegawai.csv": [JUDUL_PEGAWAI, ...baris].join("\n") };
}

function galat(teks: Record<FileDataAwal, string>): string[] {
  try {
    uraiDataAwal(teks);
  } catch (e) {
    if (e instanceof GalatDataAwal) return e.daftar;
    throw e;
  }
  throw new Error("Seharusnya ditolak.");
}

describe("uraiDataAwal", () => {
  it("menerima data yang lengkap", () => {
    const data = uraiDataAwal(berkas());
    expect(data.tim.map((t) => t.nama)).toEqual(["Sosial", "Umum"]);
    expect(data.kegiatan[1]).toEqual({ nama: "Survei B", aktif: false });
    expect(data.pegawai).toHaveLength(6);
    expect(data.pegawai[0]).toMatchObject({
      nama: "Andi Rekaan, SE",
      role: "pengelola",
      penunjukan: "ppk",
      tim: "Umum",
    });
    expect(data.pegawai[3]).toMatchObject({ tim: null, jabatan: "Kepala" });
    expect(data.pegawai[5]).toMatchObject({ username: null, email: null, jabatan: null });
    expect(data.batasWaktu).toContainEqual({ kode: "ppk", hariKerja: 5 });
    expect(data.hakAkses).toContainEqual({ role: "pengelola", menu: "serah_terima" });
  });

  it("menerima username dengan tanda hubung", () => {
    expect(uraiDataAwal(berkas()).pegawai[2].username).toBe("citra-pppk");
  });

  it("berhenti bila tidak ada Administrator", () => {
    const tanpaAdmin = PEGAWAI.map((b) => b.replace(",true,true", ",false,true"));
    expect(galat(berkas(pegawai(...tanpaAdmin)))).toEqual([
      expect.stringContaining("tidak ada Administrator"),
    ]);
  });

  it("Administrator nonaktif tidak dihitung", () => {
    const nonaktif = PEGAWAI.map((b) => b.replace(",true,true", ",true,false"));
    const daftar = galat(berkas(pegawai(...nonaktif)));
    expect(daftar.some((g) => g.includes("tidak ada Administrator"))).toBe(true);
  });

  it("menolak lebih dari dua Administrator", () => {
    const semuaAdmin = PEGAWAI.slice(0, 5).map((b) => b.replace(/,(true|false),true$/, ",true,true"));
    expect(galat(berkas(pegawai(...semuaAdmin, PEGAWAI[5])))).toContainEqual(
      expect.stringContaining("ada 5 Administrator, paling banyak 2"),
    );
  });

  it("menolak Administrator tanpa username", () => {
    const daftar = galat(berkas(pegawai(...PEGAWAI.slice(0, 5), "Gita,,,,Sosial,pelaksana,,true,true")));
    expect(daftar).toContainEqual(expect.stringContaining("Administrator wajib punya username"));
  });

  it("menolak penunjukan untuk role selain pengelola dan penunjukan rangkap", () => {
    const daftar = galat(
      berkas(
        pegawai(
          ...PEGAWAI,
          "Gita,gita,gita@contoh.go.id,,Sosial,pelaksana,ppk,false,true",
        ),
      ),
    );
    expect(daftar).toContainEqual(expect.stringContaining("hanya untuk role pengelola"));
    expect(daftar).toContainEqual(expect.stringContaining('penunjukan "ppk" sudah ada di baris 2'));
  });

  it("menolak tim yang tidak dikenal, pelaksana tanpa tim, dan role tidak dikenal", () => {
    const daftar = galat(
      berkas(
        pegawai(
          ...PEGAWAI,
          "Gita,gita,gita@contoh.go.id,,Antah,pelaksana,,false,true",
          "Hadi,hadi,hadi@contoh.go.id,,,pj,,false,true",
          "Indah,indah,indah@contoh.go.id,,Sosial,direktur,,false,true",
        ),
      ),
    );
    expect(daftar).toContainEqual(expect.stringContaining('tim "Antah" tidak ada di tim.csv'));
    expect(daftar).toContainEqual(expect.stringContaining("role pj wajib punya tim"));
    expect(daftar).toContainEqual(expect.stringContaining('role "direktur" tidak dikenal'));
  });

  it("menolak nama, username, dan email ganda", () => {
    const daftar = galat(
      berkas(pegawai(...PEGAWAI, '"Andi Rekaan, SE",andi.rekaan,andi.rekaan@contoh.go.id,,Umum,pelaksana,,false,true')),
    );
    expect(daftar).toContainEqual(expect.stringContaining('nama "Andi Rekaan, SE" sudah ada'));
    expect(daftar).toContainEqual(expect.stringContaining('username "andi.rekaan" sudah ada'));
    expect(daftar).toContainEqual(expect.stringContaining('email "andi.rekaan@contoh.go.id" sudah ada'));
  });

  it("menolak username dengan karakter lain dan pegawai berakun tanpa email", () => {
    const daftar = galat(
      berkas(
        pegawai(...PEGAWAI, "Gita,gita rekaan,gita@contoh.go.id,,Sosial,pelaksana,,false,true", "Hadi,hadi,,,Sosial,pelaksana,,false,true"),
      ),
    );
    expect(daftar).toContainEqual(expect.stringContaining('username "gita rekaan" tidak sah'));
    expect(daftar).toContainEqual(expect.stringContaining("wajib punya email"));
  });

  it("menolak lebih dari satu Pimpinan aktif", () => {
    const daftar = galat(berkas(pegawai(...PEGAWAI, "Gita,gita,gita@contoh.go.id,,,kepala,,false,true")));
    expect(daftar).toContainEqual(expect.stringContaining("kepala (Pimpinan) hanya boleh satu"));
  });

  it("menolak tanggal libur, batas waktu, dan hak akses yang salah", () => {
    const daftar = galat(
      berkas({
        "hari_libur.csv": "tanggal,keterangan,jenis\n2026-02-30,Salah,nasional\n2026-12-25,Natal,libur\n",
        "batas_waktu.csv": "kode,hari_kerja\npemasukan,0\nppk,lima\n",
        "hak_akses_menu.csv": "role,menu\npelaksana,serah-terima\npelaksana,lacak\npelaksana,lacak\n",
      }),
    );
    expect(daftar).toContainEqual(expect.stringContaining('tanggal "2026-02-30"'));
    expect(daftar).toContainEqual(expect.stringContaining('jenis "libur" tidak dikenal'));
    expect(daftar).toContainEqual(expect.stringContaining("batas_waktu.csv baris 2: hari_kerja"));
    expect(daftar).toContainEqual(expect.stringContaining("batas admin, ppspm, bendahara, pelaksana belum diisi"));
    expect(daftar).toContainEqual(expect.stringContaining('menu "serah-terima" tidak dikenal'));
    expect(daftar).toContainEqual(expect.stringContaining('baris "pelaksana/lacak" sudah ada'));
  });

  it("menolak nilai boolean selain true dan false", () => {
    expect(galat(berkas({ "tim.csv": "nama,aktif\nSosial,ya\nUmum,true\n" }))).toContainEqual(
      expect.stringContaining('aktif harus true atau false, bukan "ya"'),
    );
  });
});

describe("periksaHasilSeed (isi tabel pegawai sebelum seed di-commit)", () => {
  const p = (nama: string, ubah: Partial<{ role: "pelaksana" | "kepala"; admin: boolean; aktif: boolean }> = {}) => ({
    nama,
    role: "pelaksana" as const,
    admin: false,
    aktif: true,
    ...ubah,
  });

  it("aman: dua Administrator dan satu Pimpinan aktif", () => {
    expect(
      periksaHasilSeed([p("Andi", { admin: true }), p("Bunga", { admin: true }), p("Dodi", { role: "kepala" })]),
    ).toEqual([]);
  });

  it("ditolak: Administrator ketiga dari gabungan CSV dan Panel Admin", () => {
    const galat = periksaHasilSeed([
      p("Andi", { admin: true }),
      p("Bunga", { admin: true }),
      p("Eka", { admin: true }),
    ]);
    expect(galat).toEqual([expect.stringMatching(/3 Administrator \(Andi, Bunga, Eka\), paling banyak 2/)]);
  });

  it("ditolak: dua Pimpinan aktif", () => {
    const galat = periksaHasilSeed([p("Andi", { admin: true }), p("Dodi", { role: "kepala" }), p("Rudi", { role: "kepala" })]);
    expect(galat).toEqual([expect.stringMatching(/2 Pimpinan aktif \(Dodi, Rudi\)/)]);
  });

  it("ditolak: tidak ada Administrator aktif", () => {
    expect(periksaHasilSeed([p("Andi", { admin: true, aktif: false })])).toEqual([
      "tidak ada Administrator aktif.",
    ]);
  });

  it("pegawai nonaktif tidak dihitung", () => {
    expect(
      periksaHasilSeed([
        p("Andi", { admin: true }),
        p("Bunga", { admin: true }),
        p("Lama", { admin: true, aktif: false }),
        p("Dodi", { role: "kepala" }),
        p("Kepala Lama", { role: "kepala", aktif: false }),
      ]),
    ).toEqual([]);
  });
});
