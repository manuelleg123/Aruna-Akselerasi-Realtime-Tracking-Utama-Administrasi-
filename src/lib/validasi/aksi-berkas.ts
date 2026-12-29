import { z } from "zod";
import type { JenisAksiBerkas } from "@/lib/alur/aksi";
import { KODE_KELENGKAPAN, KODE_PEMERIKSAAN } from "@/lib/alur/tipe";
import { skemaSerahTerima } from "./serah-terima";

const JENIS_AKSI_BERKAS = [
  "periksaKelengkapan",
  "teruskanPPK",
  "kembalikanKelengkapan",
  "terimaUlang",
  "terimaPPK",
  "teruskanPPSPM",
  "kembalikanPPK",
  "terimaPPSPM",
  "teruskanBendahara",
  "kembalikanPPSPM",
  "terimaBendahara",
  "selesai",
] as const satisfies readonly JenisAksiBerkas[];

const nomor = z.string().trim().min(1).max(20);
const teks = z.string().max(2000, "Catatan paling banyak 2000 karakter.");

/**
 * Masukan server action berkas (Tahap 4). Hanya bentuk aksi yang diterima;
 * pelaku dan waktu tidak pernah diambil dari peramban, jadi kolom lain
 * (misalnya `oleh` atau `waktu`) dibuang.
 */
export const skemaAksiBerkas = z.discriminatedUnion("jenis", [
  z.object({ jenis: z.literal("serahTerima"), input: skemaSerahTerima }),
  z.object({
    jenis: z.literal("berkas"),
    id: nomor,
    aksi: z.enum(JENIS_AKSI_BERKAS),
    catatan: teks.optional(),
  }),
  z.object({
    jenis: z.literal("isiPemeriksaan"),
    id: nomor,
    kode: z.enum(KODE_PEMERIKSAAN),
    nilai: z.enum(["sesuai", "perbaikan", "na"]).optional(),
    catatan: teks.optional(),
  }),
  z.object({
    jenis: z.literal("isiKelengkapan"),
    id: nomor,
    kode: z.enum(KODE_KELENGKAPAN),
    nilai: z.enum(["ada", "tidak", "na"]),
  }),
  z.object({ jenis: z.literal("catatan"), id: nomor, teks }),
]);

export type AksiBerkas = z.infer<typeof skemaAksiBerkas>;

/** Versi berkas yang dilihat peramban: jumlah entri riwayat (riwayat hanya bertambah). */
export const skemaVersi = z.number().int().min(0).optional();
