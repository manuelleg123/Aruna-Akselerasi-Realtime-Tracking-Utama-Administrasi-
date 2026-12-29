import {
  BATAS_ADMIN,
  bolehBuka,
  JABATAN,
  LABEL_JABATAN,
  type Jabatan,
  LABEL_ADMIN,
  LABEL_MENU,
  LABEL_ROLE,
  MENU_TERKUNCI,
} from "@/lib/alur/akses";
import { panelAksi, timAdministrasi, type JenisAksiBerkas } from "@/lib/alur/aksi";
import {
  butirBelumDilampirkan,
  butirPerbaikan,
  kelengkapanKosong,
  pemeriksaanKosong,
  siapkanKelengkapanUlang,
  siapkanPemeriksaanUlang,
} from "@/lib/alur/checklist";
import { daftarPelaksana } from "@/lib/alur/lacak";
import { denganTitik, LABEL_STATUS, namaPendek } from "@/lib/alur/status";
import type {
  Berkas,
  DataAruna,
  EntriRiwayat,
  KodeKelengkapan,
  KodePemeriksaan,
  KodeStatus,
  KunciMenu,
  NilaiKelengkapan,
  NilaiPemeriksaan,
  Pengguna,
  Role,
  RoleDiatur,
  Tim,
} from "@/lib/alur/tipe";
import { tanggalWIT } from "@/lib/alur/waktu";
import { formatNomorBerkas } from "@/lib/nomor-berkas";
import { skemaPengguna, type InputPengguna } from "@/lib/validasi/pengguna";
import { skemaSerahTerima, type InputSerahTerima } from "@/lib/validasi/serah-terima";

/**
 * Semua perubahan data di tahap tampilan. Fungsi ini murni: menerima data
 * lama dan mengembalikan data baru, lengkap dengan pengecekan hak yang sama
 * dengan yang nanti dilakukan server action di backend.
 */
export type Aksi =
  | { jenis: "serahTerima"; input: InputSerahTerima }
  /** `catatan` wajib untuk "kembalikanPPSPM". */
  | { jenis: "berkas"; id: string; aksi: JenisAksiBerkas; catatan?: string }
  | {
      jenis: "isiPemeriksaan";
      id: string;
      kode: KodePemeriksaan;
      nilai?: NilaiPemeriksaan;
      catatan?: string;
    }
  | { jenis: "isiKelengkapan"; id: string; kode: KodeKelengkapan; nilai: NilaiKelengkapan }
  | { jenis: "catatan"; id: string; teks: string }
  | { jenis: "tambahPengguna"; input: InputPengguna }
  | { jenis: "ubahRole"; id: string; role: Role }
  | { jenis: "ubahTim"; id: string; tim: Tim | "" }
  | { jenis: "tunjuk"; jabatan: Jabatan; id: string | null }
  | { jenis: "tunjukAdmin"; id: string }
  | { jenis: "lepasAdmin"; id: string }
  | { jenis: "ubahAkses"; role: RoleDiatur; menu: KunciMenu; boleh: boolean };

export type HasilAksi =
  | { ok: true; data: DataAruna; pesan: string | null; idBerkas?: string }
  | { ok: false; pesan: string };

export type KonteksAksi = { oleh: Pengguna; waktu: string };

const gagal = (pesan: string): HasilAksi => ({ ok: false, pesan });

function ubahBerkas(data: DataAruna, id: string, ubah: (b: Berkas) => Berkas): DataAruna {
  return { ...data, berkas: data.berkas.map((b) => (b.id === id ? ubah(b) : b)) };
}

function catat(berkas: Berkas, entri: EntriRiwayat): Berkas {
  return {
    ...berkas,
    status: entri.jenis === "catatan" ? berkas.status : entri.jenis,
    riwayat: [...berkas.riwayat, entri],
  };
}

function ubahPengguna(data: DataAruna, id: string, ubah: (u: Pengguna) => Pengguna): DataAruna {
  return { ...data, pengguna: data.pengguna.map((u) => (u.id === id ? ubah(u) : u)) };
}

/** Salinan pengguna tanpa kolom tertentu. */
function tanpa<K extends keyof Pengguna>(u: Pengguna, ...kunci: K[]): Omit<Pengguna, K> {
  const salinan = { ...u };
  for (const k of kunci) delete salinan[k];
  return salinan;
}

function pimpinanLain(data: DataAruna, kecualiId?: string): Pengguna | undefined {
  return data.pengguna.find((u) => u.role === "kepala" && u.id !== kecualiId);
}

function tolakPimpinan(p: Pengguna): string {
  return `Role Pimpinan hanya untuk satu pengguna. Pimpinan saat ini: ${p.nama}. Ubah dulu role pengguna itu.`;
}

export function jalankanAksi(data: DataAruna, aksi: Aksi, konteks: KonteksAksi): HasilAksi {
  const { oleh, waktu } = konteks;

  switch (aksi.jenis) {
    case "serahTerima": {
      if (!bolehBuka(oleh, data.hakAkses, "serah-terima")) {
        return gagal(`Anda tidak punya akses ke menu ${LABEL_MENU["serah-terima"]}.`);
      }
      if (!timAdministrasi(oleh)) {
        return gagal(
          "Serah terima dicatat Tim Administrasi (Pengelola keuangan atau Kasubbag Umum).",
        );
      }
      const cek = skemaSerahTerima.safeParse(aksi.input);
      if (!cek.success) return gagal(cek.error.issues[0]?.message ?? "Data belum lengkap.");
      const input = cek.data;
      // Tahun menurut WIT; urutan dari penomoran_berkas (diambil server di transaksi yang sama).
      const id = formatNomorBerkas(Number(tanggalWIT(waktu).slice(0, 4)), data.urutBerkas);
      const tim = daftarPelaksana(data).find((p) => p.nama === input.pelaksana)?.tim ?? "Umum";
      const penyerah = input.penyerah || input.pelaksana;
      const berkas: Berkas = {
        id,
        pelaksana: input.pelaksana,
        tim,
        kegiatan: input.kegiatan,
        nomorST: input.nomorST,
        mulai: input.mulai,
        selesai: input.selesai,
        tujuan: input.tujuan,
        penyerah,
        penerima: oleh.nama,
        status: "diterima",
        kelengkapan: kelengkapanKosong(),
        pemeriksaan: pemeriksaanKosong(),
        riwayat: [
          {
            waktu,
            jenis: "diterima",
            oleh: oleh.nama,
            keterangan: `Diserahkan oleh ${denganTitik(penyerah)}`,
          },
        ],
      };
      return {
        ok: true,
        data: { ...data, berkas: [...data.berkas, berkas], urutBerkas: data.urutBerkas + 1 },
        pesan: `${id} diterima. Periksa kelengkapannya.`,
        idBerkas: id,
      };
    }

    case "berkas": {
      const berkas = data.berkas.find((b) => b.id === aksi.id);
      if (!berkas) return gagal("Berkas tidak ditemukan.");
      const tombol = panelAksi(oleh, berkas).tombol.find((t) => t.jenis === aksi.aksi);
      if (!tombol) return gagal("Anda tidak berhak melakukan tindakan ini.");
      if (!tombol.aktif) return gagal("Lengkapi checklist terlebih dahulu.");

      const dasar = { waktu, oleh: oleh.nama };
      const maju = (jenis: Exclude<KodeStatus, "dikembalikan">, keterangan?: string) =>
        catat(berkas, { ...dasar, jenis, ...(keterangan && { keterangan }) });
      let baru: Berkas;
      let pesan: string;
      switch (aksi.aksi) {
        case "periksaKelengkapan":
          baru = maju("diperiksa");
          pesan = `Status: ${LABEL_STATUS.diperiksa}`;
          break;
        case "teruskanPPK":
          baru = maju("diteruskan_ppk", "Kelengkapan berkas lengkap.");
          pesan = "Berkas lengkap, diteruskan ke PPK";
          break;
        case "kembalikanKelengkapan": {
          const butir = butirBelumDilampirkan(berkas.kelengkapan);
          baru = catat(berkas, {
            ...dasar,
            jenis: "dikembalikan",
            tahap: "penerimaan",
            keterangan: "Berkas belum lengkap.",
            butir,
          });
          pesan = `Dikembalikan dengan ${butir.length} kekurangan`;
          break;
        }
        case "terimaUlang":
          baru = catat(
            {
              ...berkas,
              kelengkapan: siapkanKelengkapanUlang(berkas.kelengkapan),
              pemeriksaan: siapkanPemeriksaanUlang(berkas.pemeriksaan),
            },
            {
              ...dasar,
              jenis: "ulang",
              keterangan: `Diserahkan ulang oleh ${denganTitik(berkas.pelaksana)}`,
            },
          );
          pesan = "Serah ulang tercatat. Periksa lagi kelengkapannya.";
          break;
        case "terimaPPK":
          baru = maju("diperiksa_ppk");
          pesan = `Status: ${LABEL_STATUS.diperiksa_ppk}`;
          break;
        case "teruskanPPSPM":
          baru = maju("diteruskan_ppspm", "Seluruh butir pemeriksaan PPK sesuai.");
          pesan = "Lolos pemeriksaan PPK, diteruskan ke PPSPM";
          break;
        case "kembalikanPPK": {
          const butir = butirPerbaikan(berkas.pemeriksaan);
          baru = catat(berkas, { ...dasar, jenis: "dikembalikan", tahap: "ppk", butir });
          pesan = `Dikembalikan dengan ${butir.length} catatan pemeriksaan`;
          break;
        }
        case "terimaPPSPM":
          baru = maju("penerbitan_spm");
          pesan = `Status: ${LABEL_STATUS.penerbitan_spm}`;
          break;
        case "teruskanBendahara":
          baru = maju("diteruskan_bendahara", "SPM terbit.");
          pesan = "SPM terbit, diteruskan ke Bendahara";
          break;
        case "kembalikanPPSPM": {
          const catatan = aksi.catatan?.trim();
          if (!catatan) return gagal("Tulis catatan untuk pelaksana sebelum mengembalikan berkas.");
          baru = catat(berkas, {
            ...dasar,
            jenis: "dikembalikan",
            tahap: "ppspm",
            keterangan: catatan,
          });
          pesan = "Dikembalikan ke pelaksana dengan catatan PPSPM";
          break;
        }
        case "terimaBendahara":
          baru = maju("proses_pembayaran");
          pesan = `Status: ${LABEL_STATUS.proses_pembayaran}`;
          break;
        case "selesai":
          baru = maju("selesai", "Pembayaran selesai, dinyatakan oleh Bendahara.");
          pesan = "SPJ dinyatakan selesai";
          break;
      }
      return { ok: true, data: ubahBerkas(data, berkas.id, () => baru), pesan };
    }

    case "isiPemeriksaan": {
      const berkas = data.berkas.find((b) => b.id === aksi.id);
      if (!berkas) return gagal("Berkas tidak ditemukan.");
      if (!panelAksi(oleh, berkas).ubahPemeriksaan) {
        return gagal("Pemeriksaan dokumen dilakukan oleh PPK saat berkas berstatus Diperiksa PPK.");
      }
      return {
        ok: true,
        pesan: null,
        data: ubahBerkas(data, berkas.id, (b) => {
          const lama = b.pemeriksaan[aksi.kode];
          return {
            ...b,
            pemeriksaan: {
              ...b.pemeriksaan,
              [aksi.kode]: {
                ...lama,
                ...(aksi.nilai !== undefined && { nilai: aksi.nilai }),
                ...(aksi.catatan !== undefined && { catatan: aksi.catatan }),
              },
            },
          };
        }),
      };
    }

    case "isiKelengkapan": {
      const berkas = data.berkas.find((b) => b.id === aksi.id);
      if (!berkas) return gagal("Berkas tidak ditemukan.");
      if (!panelAksi(oleh, berkas).ubahKelengkapan) {
        return gagal("Kelengkapan diperiksa Tim Administrasi saat berkas berstatus Diperiksa.");
      }
      return {
        ok: true,
        pesan: null,
        data: ubahBerkas(data, berkas.id, (b) => ({
          ...b,
          kelengkapan: { ...b.kelengkapan, [aksi.kode]: aksi.nilai },
        })),
      };
    }

    case "catatan": {
      const berkas = data.berkas.find((b) => b.id === aksi.id);
      if (!berkas) return gagal("Berkas tidak ditemukan.");
      if (!panelAksi(oleh, berkas).catatanPengendalian) {
        return gagal("Catatan pengendalian hanya untuk Kasubbag Umum dan Kepala BPS.");
      }
      const teks = aksi.teks.trim();
      if (!teks) return gagal("Tulis catatan terlebih dahulu.");
      return {
        ok: true,
        pesan: "Catatan pengendalian tersimpan",
        data: ubahBerkas(data, berkas.id, (b) =>
          catat(b, { waktu, oleh: oleh.nama, jenis: "catatan", keterangan: teks }),
        ),
      };
    }

    case "tambahPengguna": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa menambah pengguna.");
      const cek = skemaPengguna.safeParse(aksi.input);
      if (!cek.success) return gagal(cek.error.issues[0]?.message ?? "Data belum lengkap.");
      const { nama, jabatan, role, tim } = cek.data;
      if (data.pengguna.some((u) => u.nama.toLowerCase() === nama.toLowerCase())) {
        return gagal("Pengguna dengan nama ini sudah ada.");
      }
      const pimpinan = role === "kepala" ? pimpinanLain(data) : undefined;
      if (pimpinan) return gagal(tolakPimpinan(pimpinan));
      const baru: Pengguna = {
        id: `u${data.urutPengguna}`,
        nama,
        jabatan,
        role,
        ...(tim && { tim }),
      };
      return {
        ok: true,
        data: {
          ...data,
          pengguna: [...data.pengguna, baru],
          // Pegawai dengan nama yang sama kini diwakili akun pengguna.
          pegawai: data.pegawai.filter((p) => p.nama !== nama),
          urutPengguna: data.urutPengguna + 1,
        },
        pesan: `${namaPendek(nama)} ditambahkan sebagai ${LABEL_ROLE[role]}`,
      };
    }

    case "ubahRole": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa mengubah role.");
      const u = data.pengguna.find((x) => x.id === aksi.id);
      if (!u) return gagal("Pengguna tidak ditemukan.");
      if (u.id === oleh.id) return gagal("Role akun yang sedang dipakai tidak bisa diubah.");
      if (u.role === aksi.role) return { ok: true, data, pesan: null };
      const pimpinan = aksi.role === "kepala" ? pimpinanLain(data, u.id) : undefined;
      if (pimpinan) return gagal(tolakPimpinan(pimpinan));
      const butuhTim = aksi.role === "pelaksana" || aksi.role === "pj";
      const tim = u.tim ?? data.pegawai.find((p) => p.nama === u.nama)?.tim;
      if (butuhTim && !tim) {
        return gagal("Isi tim pengguna ini dulu: Pelaksana dan PJ kegiatan wajib punya tim.");
      }
      // Penunjukan PPK, PPSPM, dan Bendahara hanya untuk Pengelola keuangan.
      const lepas = aksi.role !== "pengelola" ? JABATAN.filter((j) => u[j]) : [];
      const hasil = ubahPengguna(data, u.id, (x) => ({
        ...tanpa(x, "tim", ...lepas),
        role: aksi.role,
        ...(tim && { tim }),
      }));
      return {
        ok: true,
        data: hasil,
        pesan: lepas.length
          ? `Role diubah. Penunjukan ${lepas.map((f) => LABEL_JABATAN[f]).join(" dan ")} dicabut, tunjuk pengganti.`
          : `Role ${namaPendek(u.nama)} diubah menjadi ${LABEL_ROLE[aksi.role]}`,
      };
    }

    case "ubahTim": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa mengubah tim.");
      const u = data.pengguna.find((x) => x.id === aksi.id);
      if (!u) return gagal("Pengguna tidak ditemukan.");
      if (!aksi.tim && (u.role === "pelaksana" || u.role === "pj")) {
        return gagal("Pelaksana dan PJ kegiatan wajib punya tim.");
      }
      const tim = aksi.tim;
      return {
        ok: true,
        data: ubahPengguna(data, u.id, (x) => ({ ...tanpa(x, "tim"), ...(tim && { tim }) })),
        pesan: `Tim ${namaPendek(u.nama)}: ${tim || "tidak ada"}`,
      };
    }

    case "tunjuk": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa menunjuk pejabat.");
      const { jabatan } = aksi;
      const baru = aksi.id ? data.pengguna.find((u) => u.id === aksi.id) : undefined;
      if (aksi.id && !baru) return gagal("Pengguna tidak ditemukan.");
      if (baru && baru.role !== "pengelola") {
        return gagal(
          `${LABEL_JABATAN[jabatan]} dipilih dari pengguna dengan role Pengelola keuangan.`,
        );
      }
      const rangkap = baru && JABATAN.find((j) => j !== jabatan && baru[j]);
      if (rangkap) {
        return gagal(
          `PPK, PPSPM, dan Bendahara harus tiga orang berbeda. ${namaPendek(baru.nama)} sudah ditunjuk sebagai ${LABEL_JABATAN[rangkap]}.`,
        );
      }
      return {
        ok: true,
        data: {
          ...data,
          pengguna: data.pengguna.map((u) =>
            u.id === baru?.id ? { ...tanpa(u, jabatan), [jabatan]: true } : tanpa(u, jabatan),
          ),
        },
        pesan: baru
          ? `${namaPendek(baru.nama)} ditunjuk sebagai ${LABEL_JABATAN[jabatan]}`
          : `Penunjukan ${LABEL_JABATAN[jabatan]} dikosongkan`,
      };
    }

    case "tunjukAdmin": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa menunjuk Administrator.");
      const u = data.pengguna.find((x) => x.id === aksi.id);
      if (!u) return gagal("Pengguna tidak ditemukan.");
      if (u.admin) return { ok: true, data, pesan: null };
      const admin = data.pengguna.filter((x) => x.admin);
      if (admin.length >= BATAS_ADMIN) {
        return gagal(
          `${LABEL_ADMIN} paling banyak ${BATAS_ADMIN} orang: ${denganTitik(admin.map((x) => x.nama).join(" dan "))} Lepas salah satu dulu.`,
        );
      }
      // PPK, PPSPM, atau Bendahara boleh merangkap admin (keputusan 23 Des 2026).
      return {
        ok: true,
        data: ubahPengguna(data, u.id, (x) => ({ ...x, admin: true })),
        pesan: `${namaPendek(u.nama)} ditunjuk sebagai ${LABEL_ADMIN}`,
      };
    }

    case "lepasAdmin": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa melepas Administrator.");
      const u = data.pengguna.find((x) => x.id === aksi.id);
      if (!u) return gagal("Pengguna tidak ditemukan.");
      if (!u.admin) return { ok: true, data, pesan: null };
      // Karena admin tidak bisa melepas dirinya sendiri, selalu tersisa minimal 1 admin.
      if (u.id === oleh.id)
        return gagal(`Anda tidak bisa melepas penunjukan ${LABEL_ADMIN} Anda sendiri.`);
      return {
        ok: true,
        data: ubahPengguna(data, u.id, (x) => tanpa(x, "admin")),
        pesan: `${namaPendek(u.nama)} tidak lagi ${LABEL_ADMIN}, kembali sebagai ${LABEL_ROLE[u.role]}`,
      };
    }

    case "ubahAkses": {
      if (!oleh.admin) return gagal("Hanya Administrator yang bisa mengubah hak akses.");
      if (aksi.menu === MENU_TERKUNCI) return gagal("Lacak SPJ selalu terbuka untuk semua role.");
      if (aksi.menu === "admin")
        return gagal(`Menu ${LABEL_MENU.admin} hanya untuk Administrator.`);
      const lama = data.hakAkses[aksi.role];
      const baru = aksi.boleh
        ? [...new Set([...lama, aksi.menu])]
        : lama.filter((m) => m !== aksi.menu);
      return {
        ok: true,
        data: { ...data, hakAkses: { ...data.hakAkses, [aksi.role]: baru } },
        pesan: `Akses ${LABEL_ROLE[aksi.role]}: ${LABEL_MENU[aksi.menu]} ${aksi.boleh ? "dibuka" : "ditutup"}`,
      };
    }
  }
}
