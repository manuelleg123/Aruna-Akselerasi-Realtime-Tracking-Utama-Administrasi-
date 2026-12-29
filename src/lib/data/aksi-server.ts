"use server";

import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { DataAruna, HakAkses, Pengguna } from "@/lib/alur/tipe";
import { tanggalWIT } from "@/lib/alur/waktu";
import { jalankanAksi } from "@/lib/data/aksi";
import { tolakPilihanSerahTerima } from "@/lib/data/aturan-referensi";
import { INCLUDE_BERKAS } from "@/lib/data/basis-data";
import { bedaBerkas, type BedaBerkas } from "@/lib/data/beda-berkas";
import { keBerkas } from "@/lib/data/pemeta";
import { uraiNomorBerkas } from "@/lib/nomor-berkas";
import { prisma } from "@/lib/prisma";
import { periksaAksi } from "@/lib/sesi";
import { skemaAksiBerkas, skemaVersi, type AksiBerkas } from "@/lib/validasi/aksi-berkas";

export type HasilAksiBerkas =
  | { ok: true; pesan: string | null; idBerkas?: string }
  /** `konflik`: berkas sudah diubah orang lain; data terbaru sudah dimuat ulang. */
  | { ok: false; pesan: string; konflik?: boolean };

const PESAN_KONFLIK =
  "Berkas ini baru saja diubah orang lain. Data terbaru sudah dimuat; periksa lagi sebelum melanjutkan.";

type Tx = Prisma.TransactionClient;

/** Penolakan di dalam transaksi: dilempar agar semua perubahan dibatalkan (rollback). */
class TolakAksi extends Error {
  constructor(readonly hasil: Extract<HasilAksiBerkas, { ok: false }>) {
    super(hasil.pesan);
  }
}
const tolak = (pesan: string, konflik?: boolean): never => {
  throw new TolakAksi({ ok: false, pesan, ...(konflik && { konflik }) });
};
type Pelaku = { pengguna: Pengguna; pegawaiId: number };

/**
 * Kegiatan atau distrik tujuan untuk serah terima baru, dengan kunci baca
 * (LOCK IN SHARE MODE): penonaktifan yang bersamaan dari Data Referensi
 * menunggu sampai serah terima ini selesai, jadi berkas baru tidak pernah
 * tercatat dengan data yang sudah nonaktif. Ditolak bila tidak ada atau nonaktif.
 */
async function pilihanReferensi(tx: Tx, jenis: "kegiatan" | "tujuan", nama: string): Promise<number> {
  const baris = await tx.$queryRaw<{ id: number | bigint; aktif: number | boolean }[]>`
    SELECT id, aktif FROM ${Prisma.raw(jenis)} WHERE nama = ${nama} LOCK IN SHARE MODE`;
  const b = baris[0];
  const ditolak = tolakPilihanSerahTerima(jenis, nama, b ? { aktif: Boolean(Number(b.aktif)) } : null);
  if (ditolak) return tolak(ditolak);
  return Number(b!.id);
}

/** Data minimum untuk `jalankanAksi`: satu berkas dan hak akses dari tabel. */
function dataUntukAksi(hakAkses: HakAkses, ubah: Partial<DataAruna>): DataAruna {
  return {
    berkas: [],
    pengguna: [],
    pegawai: [],
    hakAkses,
    kegiatan: [],
    distrik: [],
    urutBerkas: 1,
    urutPengguna: 1,
    ...ubah,
  };
}

/** Menulis perbedaan berkas: status, checklist, dan entri riwayat baru. */
async function simpanBeda(tx: Tx, berkasId: number, beda: BedaBerkas, pelaku: Pelaku) {
  if (beda.status) {
    await tx.berkas.update({ where: { id: berkasId }, data: { status: beda.status } });
  }
  for (const { kode, nilai } of beda.kelengkapan) {
    await tx.kelengkapanBerkas.upsert({
      where: { berkasId_kode: { berkasId, kode } },
      update: { nilai: nilai ?? "kosong" },
      create: { berkasId, kode, nilai: nilai ?? "kosong" },
    });
  }
  for (const { kode, butir } of beda.pemeriksaan) {
    const isi = {
      nilai: butir.nilai ?? ("kosong" as const),
      catatan: butir.catatan ?? null,
      catatanSebelumnya: butir.catatanSebelumnya ?? null,
    };
    await tx.pemeriksaanBerkas.upsert({
      where: { berkasId_kode: { berkasId, kode } },
      update: isi,
      create: { berkasId, kode, ...isi },
    });
  }
  for (const e of beda.riwayatBaru) {
    // Pelaku selalu akun yang login, bukan nama di entri.
    if (e.oleh !== pelaku.pengguna.nama) throw new Error("Pelaku entri riwayat tidak sah.");
    await tx.riwayatBerkas.create({
      data: {
        berkasId,
        jenis: e.jenis,
        tahapKembali: e.tahap ?? null,
        keterangan: e.keterangan ?? null,
        olehId: pelaku.pegawaiId,
        waktu: new Date(e.waktu),
        ...(e.butir?.length && { butir: { createMany: { data: e.butir } } }),
      },
    });
  }
}

/**
 * Aksi atas berkas yang sudah ada (keputusan desain nomor 3): kunci baris
 * berkas, muat ulang, cek versi, jalankan `jalankanAksi`, lalu simpan
 * hasilnya. Semuanya di dalam satu transaksi.
 */
async function aksiBerkasAda(
  tx: Tx,
  aksi: Exclude<AksiBerkas, { jenis: "serahTerima" }>,
  versi: number | undefined,
  pelaku: Pelaku,
  hakAkses: HakAkses,
): Promise<HasilAksiBerkas> {
  // Kunci baris berkas sampai transaksi selesai. Permintaan lain atas berkas
  // yang sama menunggu di sini, lalu membaca data sesudah perubahan ini.
  const kunci = await tx.$queryRaw<{ id: number }[]>`
    SELECT id FROM berkas WHERE nomor = ${aksi.id} FOR UPDATE`;
  const berkasId = kunci[0]?.id;
  if (berkasId === undefined) tolak("Berkas tidak ditemukan.");

  const lama = keBerkas(
    await tx.berkas.findUniqueOrThrow({ where: { id: berkasId }, include: INCLUDE_BERKAS }),
  );
  // Perpindahan status wajib membawa versi yang dilihat pengguna, agar dua
  // orang yang menekan tombol yang sama hanya menghasilkan satu entri.
  if (aksi.jenis === "berkas" && versi !== lama.riwayat.length) tolak(PESAN_KONFLIK, true);

  const waktu = new Date().toISOString();
  const hasil = jalankanAksi(dataUntukAksi(hakAkses, { berkas: [lama] }), aksi, {
    oleh: pelaku.pengguna,
    waktu,
  });
  if (!hasil.ok) return tolak(hasil.pesan);

  const baru = hasil.data.berkas.find((b) => b.id === lama.id);
  if (!baru) throw new Error("Berkas hilang dari hasil aksi.");
  await simpanBeda(tx, berkasId!, bedaBerkas(lama, baru), pelaku);
  return { ok: true, pesan: hasil.pesan };
}

/**
 * Serah terima: berkas baru dengan nomor dari penomoran_berkas (keputusan
 * desain nomor 9). Nomor dinaikkan secara atomik dan barisnya terkunci sampai
 * transaksi selesai, jadi dua serah terima bersamaan mendapat nomor berbeda.
 */
async function serahTerima(
  tx: Tx,
  aksi: Extract<AksiBerkas, { jenis: "serahTerima" }>,
  pelaku: Pelaku,
  hakAkses: HakAkses,
): Promise<HasilAksiBerkas> {
  const { input } = aksi;
  const [pelaksana, umum] = await Promise.all([
    tx.pegawai.findFirst({
      where: { nama: input.pelaksana, aktif: true },
      select: { id: true, tim: { select: { id: true, nama: true } } },
    }),
    tx.tim.findUnique({ where: { nama: "Umum" }, select: { id: true } }),
  ]);
  if (!pelaksana) return tolak("Pelaksana tidak ditemukan atau sudah nonaktif.");
  const kegiatanId = await pilihanReferensi(tx, "kegiatan", input.kegiatan);
  const tujuanId = await pilihanReferensi(tx, "tujuan", input.tujuan);
  // Pelaksana tanpa tim dicatat sebagai tim Umum (keputusan desain nomor 1).
  const tim = pelaksana.tim ?? (umum && { id: umum.id, nama: "Umum" });
  if (!tim) throw new Error("Tim Umum tidak ada di tabel tim.");

  const waktu = new Date().toISOString();
  const tahun = Number(tanggalWIT(waktu).slice(0, 4));
  await tx.$executeRaw`
    INSERT INTO penomoran_berkas (tahun, nomor_terakhir) VALUES (${tahun}, 1)
    ON DUPLICATE KEY UPDATE nomor_terakhir = nomor_terakhir + 1`;
  const { nomorTerakhir } = await tx.penomoranBerkas.findUniqueOrThrow({ where: { tahun } });

  const hasil = jalankanAksi(
    dataUntukAksi(hakAkses, {
      pegawai: [{ nama: input.pelaksana, tim: tim.nama as DataAruna["pegawai"][number]["tim"] }],
      urutBerkas: nomorTerakhir,
    }),
    aksi,
    { oleh: pelaku.pengguna, waktu },
  );
  // Ditolak (hak atau masukan): rollback, termasuk kenaikan nomor di atas.
  if (!hasil.ok) return tolak(hasil.pesan);
  const b = hasil.data.berkas.find((x) => x.id === hasil.idBerkas);
  if (!b || uraiNomorBerkas(b.id)?.urut !== nomorTerakhir) {
    throw new Error("Nomor berkas baru tidak sesuai penomoran.");
  }

  const { id: berkasId } = await tx.berkas.create({
    data: {
      nomor: b.id,
      pelaksanaId: pelaksana.id,
      timId: tim.id,
      kegiatanId,
      tujuanId,
      nomorSt: b.nomorST,
      tanggalMulai: new Date(`${b.mulai}T00:00:00.000Z`),
      tanggalSelesai: new Date(`${b.selesai}T00:00:00.000Z`),
      penyerah: b.penyerah,
      penerimaId: pelaku.pegawaiId,
      status: b.status,
      kelengkapan: {
        createMany: {
          data: Object.entries(b.kelengkapan).map(([kode, nilai]) => ({ kode, nilai: nilai ?? "kosong" })),
        },
      },
      pemeriksaan: {
        createMany: {
          data: Object.entries(b.pemeriksaan).map(([kode, p]) => ({ kode, nilai: p.nilai ?? "kosong" })),
        },
      },
    },
    select: { id: true },
  });
  await simpanBeda(
    tx,
    berkasId,
    { status: null, kelengkapan: [], pemeriksaan: [], riwayatBaru: b.riwayat },
    pelaku,
  );
  return { ok: true, pesan: hasil.pesan, idBerkas: b.id };
}

/**
 * Server action untuk semua aksi berkas: serah terima, 12 tombol perpindahan
 * status, isi checklist, dan catatan pengendalian (Tahap 4 issue backend).
 *
 * Pelaku dan waktu ditentukan di sini dari sesi dan jam server; peramban hanya
 * mengirim aksi dan versi berkas yang sedang dilihat. Pelaku selalu akun
 * yang login.
 */
export async function jalankanAksiBerkas(
  masukan: unknown,
  versi?: unknown,
): Promise<HasilAksiBerkas> {
  const cekAksi = skemaAksiBerkas.safeParse(masukan);
  const cekVersi = skemaVersi.safeParse(versi);
  if (!cekAksi.success || !cekVersi.success) {
    return { ok: false, pesan: cekAksi.error?.issues[0]?.message ?? "Permintaan tidak valid." };
  }
  const aksi = cekAksi.data;

  // Sesi, pegawai aktif, wajib ganti kata sandi, dan hak menu.
  const periksa = await periksaAksi(aksi.jenis === "serahTerima" ? "serah-terima" : "register");
  if (!periksa.ok) return { ok: false, pesan: periksa.pesan };
  const pelaku = { pengguna: periksa.identitas.pengguna, pegawaiId: periksa.identitas.pegawaiId };

  let hasil: HasilAksiBerkas;
  try {
    hasil = await prisma.$transaction(
      (tx) =>
        aksi.jenis === "serahTerima"
          ? serahTerima(tx, aksi, pelaku, periksa.hakAkses)
          : aksiBerkasAda(tx, aksi, cekVersi.data, pelaku, periksa.hakAkses),
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 },
    );
  } catch (e) {
    if (e instanceof TolakAksi) {
      hasil = e.hasil;
    } else if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      hasil = { ok: false, pesan: "Nomor berkas bentrok. Coba simpan sekali lagi.", konflik: true };
    } else {
      throw e;
    }
  }

  // Muat ulang data halaman dari server: sesudah berhasil, juga sesudah
  // konflik agar pengguna melihat keadaan terbaru.
  if (hasil.ok || hasil.konflik) refresh();
  return hasil;
}
