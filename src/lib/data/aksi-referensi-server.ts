"use server";

import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { Pengguna } from "@/lib/alur/tipe";
import {
  LABEL_REFERENSI,
  rapikanNama,
  tolakAksiReferensi,
} from "@/lib/data/aturan-referensi";
import { prisma } from "@/lib/prisma";
import { periksaAksi } from "@/lib/sesi";
import { skemaAksiReferensi, type AksiReferensi } from "@/lib/validasi/aksi-referensi";

export type HasilAksiReferensi = { ok: true; pesan: string } | { ok: false; pesan: string };

type Tx = Prisma.TransactionClient;

/** Penolakan di dalam transaksi: dilempar agar semua perubahan dibatalkan. */
class TolakAksi extends Error {}

/**
 * Tabel kegiatan dan tujuan punya bentuk yang sama (id, nama unik, aktif,
 * relasi berkas), jadi keduanya dipakai lewat delegate yang sama.
 */
function tabel(tx: Tx, jenis: AksiReferensi["jenis"]) {
  return (jenis === "kegiatan" ? tx.kegiatan : tx.tujuan) as unknown as Prisma.TransactionClient["kegiatan"];
}

async function jalankanDiTransaksi(
  tx: Tx,
  aksi: AksiReferensi,
  oleh: Pick<Pengguna, "role" | "admin">,
): Promise<string> {
  // Kunci seluruh tabel (kecil) agar dua orang yang menyimpan bersamaan
  // diproses bergantian, sama seperti Panel Admin mengunci tabel pegawai.
  // Nama tabel berasal dari enum yang sudah divalidasi, bukan dari peramban.
  await tx.$queryRaw`SELECT id FROM ${Prisma.raw(aksi.jenis)} ORDER BY id FOR UPDATE`;
  const t = tabel(tx, aksi.jenis);
  const baris = await t.findMany({
    select: { id: true, nama: true, aktif: true, _count: { select: { berkas: true } } },
  });
  const daftar = baris.map((b) => ({ id: String(b.id), nama: b.nama, aktif: b.aktif }));

  const ditolak = tolakAksiReferensi(aksi, oleh, daftar);
  if (ditolak) throw new TolakAksi(ditolak);

  const { tunggal } = LABEL_REFERENSI[aksi.jenis];
  if (aksi.aksi === "tambah") {
    const nama = rapikanNama(aksi.nama);
    await t.create({ data: { nama, aktif: true } });
    return `${nama} ditambahkan ke daftar ${tunggal}.`;
  }

  const sasaran = baris.find((b) => String(b.id) === aksi.id)!;
  const jumlah = sasaran._count.berkas;
  switch (aksi.aksi) {
    case "gantiNama": {
      const nama = rapikanNama(aksi.nama);
      await t.update({ where: { id: sasaran.id }, data: { nama } });
      return jumlah > 0
        ? `Nama diganti menjadi ${nama}. ${jumlah} berkas ikut menampilkan nama baru.`
        : `Nama diganti menjadi ${nama}.`;
    }
    case "nonaktifkan":
      await t.update({ where: { id: sasaran.id }, data: { aktif: false } });
      return `${sasaran.nama} dinonaktifkan dan tidak bisa dipilih lagi untuk serah terima baru.${
        jumlah > 0 ? ` ${jumlah} berkas lama tetap memakainya.` : ""
      }`;
    case "aktifkan":
      await t.update({ where: { id: sasaran.id }, data: { aktif: true } });
      return `${sasaran.nama} diaktifkan kembali.`;
  }
}

/**
 * Server action Data Referensi (Tahap 7): tambah, ganti nama, nonaktifkan,
 * dan aktifkan kembali kegiatan atau distrik tujuan. Pola sama dengan Panel
 * Admin: masukan divalidasi, hak (Kasubbag Umum atau Administrator) diperiksa
 * di server, tabel dikunci, data dimuat ulang, aturan dijalankan, lalu
 * disimpan dalam satu transaksi. Tidak ada aksi hapus.
 */
export async function jalankanAksiReferensi(masukan: unknown): Promise<HasilAksiReferensi> {
  const cek = skemaAksiReferensi.safeParse(masukan);
  if (!cek.success) return { ok: false, pesan: cek.error.issues[0]?.message ?? "Permintaan tidak valid." };
  const aksi = cek.data;

  const periksa = await periksaAksi("referensi");
  if (!periksa.ok) return { ok: false, pesan: periksa.pesan };
  const { pengguna } = periksa.identitas;

  let hasil: HasilAksiReferensi;
  try {
    const pesan = await prisma.$transaction((tx) => jalankanDiTransaksi(tx, aksi, pengguna), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 15_000,
    });
    hasil = { ok: true, pesan };
  } catch (e) {
    if (e instanceof TolakAksi) {
      hasil = { ok: false, pesan: e.message };
    } else if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      // Indeks unik database juga menganggap huruf beraksen sama (mis. é = e).
      hasil = {
        ok: false,
        pesan: `Nama itu sudah dipakai ${LABEL_REFERENSI[aksi.jenis].tunggal} lain. Periksa daftar, termasuk yang nonaktif.`,
      };
    } else {
      throw e;
    }
  }
  if (hasil.ok) refresh();
  return hasil;
}
