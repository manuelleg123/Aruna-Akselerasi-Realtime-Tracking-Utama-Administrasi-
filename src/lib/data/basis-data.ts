import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { bolehBuka } from "@/lib/alur/akses";
import { batasTahapDari } from "@/lib/alur/tahap";
import type { Kalender } from "@/lib/alur/kalender";
import { TIM, type Berkas, type DataAruna, type KunciMenu, type Pegawai, type Tim } from "@/lib/alur/tipe";
import { tanggalWIT } from "@/lib/alur/waktu";
import {
  hakAksesUntukKlien,
  kePengguna,
  lingkupLacak,
  type IdentitasKlien,
} from "@/lib/data/identitas";
import type { BarisReferensi } from "@/lib/data/aturan-referensi";
import { ambilDataDashboard, ambilLamaProsesTahap } from "@/lib/data/kueri";
import { keBerkas, keKalender } from "@/lib/data/pemeta";
import { prisma } from "@/lib/prisma";
import { ambilHakAkses, ambilIdentitas } from "@/lib/sesi";
import type { JenisReferensi } from "@/lib/validasi/aksi-referensi";

/*
 * Lapisan baca dari database (Tahap 3 issue backend). Setiap fungsi yang
 * diekspor memeriksa sendiri identitas dan hak menu pemanggil, lalu hanya
 * mengembalikan data yang boleh dilihatnya. Hasilnya dikirim ke peramban,
 * jadi jangan menambah kolom yang tidak dibutuhkan halaman.
 */

/** Data halaman yang dikirim ke peramban: bagian dari `DataAruna`. */
export type DataHalaman = Partial<Omit<DataAruna, "hakAkses">>;

/** Relasi yang dibutuhkan pemeta `keBerkas`. */
export const INCLUDE_BERKAS = {
  pelaksana: { select: { nama: true } },
  penerima: { select: { nama: true } },
  tim: { select: { nama: true } },
  kegiatan: { select: { nama: true } },
  tujuan: { select: { nama: true } },
  kelengkapan: { select: { kode: true, nilai: true } },
  pemeriksaan: { select: { kode: true, nilai: true, catatan: true, catatanSebelumnya: true } },
  riwayat: {
    select: {
      id: true,
      jenis: true,
      tahapKembali: true,
      keterangan: true,
      waktu: true,
      oleh: { select: { nama: true } },
      butir: { select: { kode: true, catatan: true } },
    },
    orderBy: [{ waktu: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.BerkasInclude;

/** Berkas urut dari yang paling lama dicatat, sama seperti data dummy. */
async function cariBerkas(where: Prisma.BerkasWhereInput = {}): Promise<Berkas[]> {
  const baris = await prisma.berkas.findMany({ where, include: INCLUDE_BERKAS, orderBy: { id: "asc" } });
  return baris.map(keBerkas);
}

/** Hari libur dan batas waktu dari tabel (keputusan desain nomor 7). */
export const ambilKalender = cache(async (): Promise<Kalender> => {
  const [libur, batas] = await Promise.all([
    prisma.hariLibur.findMany({ select: { tanggal: true } }),
    prisma.batasWaktu.findMany(),
  ]);
  return keKalender(libur, batas);
});

/** Identitas aktif yang boleh membuka `menu`. Lapis kedua setelah penjaga halaman. */
async function wajibMenu(menu: KunciMenu) {
  const identitas = await ambilIdentitas();
  if (identitas.status !== "aktif" || identitas.wajibGantiSandi) {
    throw new Error("Akses data ditolak: akun belum boleh memakai aplikasi.");
  }
  if (!bolehBuka(identitas.pengguna, await ambilHakAkses(), menu)) {
    throw new Error(`Akses data ditolak: menu ${menu}.`);
  }
  return identitas;
}

function timSah(nama: string | undefined): Tim {
  return (TIM as readonly string[]).includes(nama ?? "") ? (nama as Tim) : "Umum";
}

/** Pegawai aktif sebagai calon pelaksana. Tanpa tim dicatat sebagai Umum. */
async function cariPegawai(where: Prisma.PegawaiWhereInput = {}): Promise<Pegawai[]> {
  const baris = await prisma.pegawai.findMany({
    where: { aktif: true, ...where },
    select: { nama: true, tim: { select: { nama: true } } },
    orderBy: { id: "asc" },
  });
  return baris.map((p) => ({ nama: p.nama, tim: timSah(p.tim?.nama) }));
}

/** Dashboard: hanya hasil ringkasan yang sudah dihitung di server. */
export async function ambilDataDashboardDb(sekarang: string) {
  await wajibMenu("dashboard");
  const [berkas, kalender] = await Promise.all([cariBerkas(), ambilKalender()]);
  return {
    ringkasan: ambilDataDashboard({ berkas }, sekarang, kalender),
    lamaTahap: ambilLamaProsesTahap({ berkas }, kalender),
    batasTahap: batasTahapDari(kalender),
  };
}

/** Daftar Pengajuan Berkas: semua berkas. Saringan dan halaman di peramban. */
export async function ambilDataRegister(): Promise<DataHalaman> {
  await wajibMenu("register");
  const [berkas, kegiatan] = await Promise.all([
    cariBerkas(),
    // Filter kegiatan: yang aktif, ditambah yang nonaktif selama masih punya berkas.
    prisma.kegiatan.findMany({
      where: { OR: [{ aktif: true }, { berkas: { some: {} } }] },
      select: { nama: true },
      orderBy: { id: "asc" },
    }),
  ]);
  return { berkas, kegiatan: kegiatan.map((k) => k.nama) };
}

/** Detail satu berkas menurut nomornya. */
export async function ambilDataDetail(nomor: string): Promise<DataHalaman> {
  await wajibMenu("register");
  return { berkas: await cariBerkas({ nomor }) };
}

/**
 * Data Referensi: semua kegiatan dan distrik tujuan, termasuk yang nonaktif,
 * beserta jumlah berkas yang memakainya. Hanya untuk Kasubbag Umum dan
 * Administrator.
 */
export async function ambilDataReferensi(): Promise<Record<JenisReferensi, BarisReferensi[]>> {
  await wajibMenu("referensi");
  const pilih = { id: true, nama: true, aktif: true, _count: { select: { berkas: true } } } as const;
  const [kegiatan, tujuan] = await Promise.all([
    prisma.kegiatan.findMany({ select: pilih, orderBy: { id: "asc" } }),
    prisma.tujuan.findMany({ select: pilih, orderBy: { id: "asc" } }),
  ]);
  const ke = (b: (typeof kegiatan)[number]): BarisReferensi => ({
    id: String(b.id),
    nama: b.nama,
    aktif: b.aktif,
    jumlahBerkas: b._count.berkas,
  });
  return { kegiatan: kegiatan.map(ke), tujuan: tujuan.map(ke) };
}

/** Serah Terima: pelaksana, kegiatan, dan tujuan yang aktif, serta nomor urut berikutnya. */
export async function ambilDataSerahTerima(sekarang: string): Promise<DataHalaman> {
  await wajibMenu("serah-terima");
  const tahun = Number(tanggalWIT(sekarang).slice(0, 4));
  const [pegawai, kegiatan, tujuan, nomor] = await Promise.all([
    cariPegawai(),
    prisma.kegiatan.findMany({ where: { aktif: true }, select: { nama: true }, orderBy: { id: "asc" } }),
    prisma.tujuan.findMany({ where: { aktif: true }, select: { nama: true }, orderBy: { id: "asc" } }),
    prisma.penomoranBerkas.findUnique({ where: { tahun } }),
  ]);
  return {
    pegawai,
    kegiatan: kegiatan.map((k) => k.nama),
    distrik: tujuan.map((t) => t.nama),
    urutBerkas: (nomor?.nomorTerakhir ?? 0) + 1,
  };
}

/**
 * Lacak SPJ, dibatasi di server menurut identitas yang login:
 * - Pelaksana (bukan Administrator): hanya berkas miliknya.
 * - PJ (bukan Administrator): berkas timnya, berkas anggota timnya, dan miliknya.
 * - Role lain dan Administrator: semua berkas.
 */
export async function ambilDataLacak(): Promise<DataHalaman> {
  const identitas = await wajibMenu("lacak");
  const { pengguna, pegawaiId } = identitas;

  const lingkup = lingkupLacak(pengguna);
  if (lingkup === "diri") {
    return { berkas: await cariBerkas({ pelaksanaId: pegawaiId }), pegawai: [] };
  }

  if (lingkup === "tim") {
    const diri = await prisma.pegawai.findUniqueOrThrow({
      where: { id: pegawaiId },
      select: { timId: true },
    });
    if (diri.timId === null) {
      return { berkas: await cariBerkas({ pelaksanaId: pegawaiId }), pegawai: [] };
    }
    const anggota = await prisma.pegawai.findMany({
      where: { timId: diri.timId, aktif: true },
      select: { id: true },
    });
    const [berkas, pegawai] = await Promise.all([
      cariBerkas({
        OR: [
          { timId: diri.timId },
          { pelaksanaId: { in: [pegawaiId, ...anggota.map((a) => a.id)] } },
        ],
      }),
      cariPegawai({ timId: diri.timId }),
    ]);
    return { berkas, pegawai };
  }

  const [berkas, pegawai] = await Promise.all([cariBerkas(), cariPegawai()]);
  return { berkas, pegawai };
}

/** Status akun untuk Daftar Pengguna di Panel Admin. */
export type InfoAkun = {
  /** Id pengguna (= id pegawai). */
  id: string;
  username: string;
  aktif: boolean;
  wajibGantiSandi: boolean;
};

/**
 * Panel Admin, hanya untuk Administrator: semua pegawai berakun, termasuk yang
 * nonaktif (agar bisa diaktifkan lagi), beserta status akunnya, dan pegawai
 * aktif yang belum punya akun (calon nama saat menambah pengguna).
 */
export async function ambilDataAdmin(): Promise<{ data: DataHalaman; akun: InfoAkun[] }> {
  await wajibMenu("admin");
  const baris = await prisma.pegawai.findMany({
    select: {
      id: true,
      userId: true,
      nama: true,
      jabatan: true,
      role: true,
      admin: true,
      aktif: true,
      wajibGantiSandi: true,
      tim: { select: { nama: true } },
      penunjukan: { select: { jabatan: true } },
      user: { select: { username: true } },
    },
    orderBy: { id: "asc" },
  });
  const berakun = baris.filter((p) => p.userId);
  const pegawai = baris
    .filter((p) => !p.userId && p.aktif)
    .map((p) => ({ nama: p.nama, tim: timSah(p.tim?.nama) }));
  return {
    data: { pengguna: berakun.map(kePengguna), pegawai },
    akun: berakun.map((p) => ({
      id: String(p.id),
      username: p.user?.username ?? "",
      aktif: p.aktif,
      wajibGantiSandi: p.wajibGantiSandi,
    })),
  };
}

/**
 * Data sesi untuk layout aplikasi (sidebar, hitungan hari kerja di
 * peramban). `null` bila akun belum boleh memakai aplikasi; halamannya sendiri
 * yang mengarahkan.
 */
export async function ambilIdentitasKlien(): Promise<IdentitasKlien | null> {
  const identitas = await ambilIdentitas();
  if (identitas.status !== "aktif" || identitas.wajibGantiSandi) return null;
  const [hakAkses, kalender] = await Promise.all([ambilHakAkses(), ambilKalender()]);
  return {
    pengguna: identitas.pengguna,
    hakAkses: hakAksesUntukKlien(identitas.pengguna, hakAkses),
    kalender,
  };
}
