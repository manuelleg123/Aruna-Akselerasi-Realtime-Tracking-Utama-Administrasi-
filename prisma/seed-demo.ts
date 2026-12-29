/**
 * `npm run db:seed:demo`: memasukkan berkas dummy dari
 * prisma/seed-data/berkas_demo.json. Hanya untuk pengembangan.
 *
 * - Jalankan `npm run db:seed` dulu; nama pegawai, tim, kegiatan, dan tujuan
 *   di file demo harus sudah ada di database.
 * - Berkas yang nomornya sudah ada dilewati, jadi aman dijalankan berulang.
 * - `penomoran_berkas` disetel ke nomor terakhir yang ada di tabel berkas.
 * - Juga mengisi ulang tabel `contoh` untuk halaman /uji (dihapus di Tahap 6).
 * - Hapus lagi dengan `npm run db:hapus:demo`.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { petakanBerkasDemo } from "./seed/demo";
import { setelPenomoran } from "./seed/penomoran";

const FILE_DEMO = path.join(process.cwd(), "prisma", "seed-data", "berkas_demo.json");

const NAMA_CONTOH = [
  "Perjalanan dinas Teminabuan",
  "Pendataan Kokoda",
  "Supervisi Inanwatan",
  "Monitoring Seremuk",
  "Pelatihan petugas Moswaren",
  "Rapat koordinasi Sorong",
  "Pendataan Wayer",
  "Supervisi Saifi",
  "Monitoring Konda",
  "Pendataan Kais",
];

async function seedContoh() {
  const sekarang = new Date();
  await prisma.contoh.deleteMany();
  await prisma.contoh.createMany({
    data: NAMA_CONTOH.map((nama, i) => ({
      nama,
      tanggal: new Date(
        Date.UTC(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() - i * 3),
      ),
    })),
  });
  console.log(`- ${NAMA_CONTOH.length} baris tabel contoh (halaman /uji) dibuat ulang.`);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("db:seed:demo menolak jalan saat NODE_ENV=production. Data demo hanya untuk pengembangan.");
  }

  let isi: unknown;
  try {
    isi = JSON.parse(readFileSync(FILE_DEMO, "utf8"));
  } catch (e) {
    throw new Error(`Tidak bisa membaca ${FILE_DEMO}: ${(e as Error).message}`);
  }

  const peta = {
    pegawai: new Map((await prisma.pegawai.findMany()).map((x) => [x.nama, x.id])),
    tim: new Map((await prisma.tim.findMany()).map((x) => [x.nama, x.id])),
    kegiatan: new Map((await prisma.kegiatan.findMany()).map((x) => [x.nama, x.id])),
    tujuan: new Map((await prisma.tujuan.findMany()).map((x) => [x.nama, x.id])),
  };
  if (peta.pegawai.size === 0) {
    throw new Error("Tabel pegawai masih kosong. Jalankan `npm run db:seed` dulu.");
  }

  console.log("Memasukkan berkas demo...");
  const daftar = petakanBerkasDemo(isi, peta);
  const sudahAda = new Set(
    (await prisma.berkas.findMany({
      where: { nomor: { in: daftar.map((b) => b.nomor) } },
      select: { nomor: true },
    })).map((b) => b.nomor),
  );

  let dibuat = 0;
  await prisma.$transaction(
    async (tx) => {
      for (const b of daftar) {
        if (sudahAda.has(b.nomor)) continue;
        const { kelengkapan, pemeriksaan, riwayat, ...kolom } = b;
        const { id } = await tx.berkas.create({
          data: {
            ...kolom,
            kelengkapan: { createMany: { data: kelengkapan } },
            pemeriksaan: { createMany: { data: pemeriksaan } },
          },
          select: { id: true },
        });
        // Satu per satu agar id riwayat mengikuti urutan entri.
        for (const { butir, ...r } of riwayat) {
          await tx.riwayatBerkas.create({
            data: {
              ...r,
              berkasId: id,
              ...(butir.length > 0 && { butir: { createMany: { data: butir } } }),
            },
          });
        }
        dibuat++;
      }
      await setelPenomoran(tx);
    },
    { timeout: 60_000 },
  );

  console.log(`- ${dibuat} berkas demo dibuat, ${sudahAda.size} sudah ada dan dilewati.`);
  await seedContoh();
  console.log("Seed demo selesai.");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
