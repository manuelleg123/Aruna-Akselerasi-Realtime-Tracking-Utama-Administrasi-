import { z } from "zod";

/**
 * Form serah terima berkas: hanya data berkas. Kelengkapan diperiksa sesudahnya
 * di detail berkas. Dipakai form (klien) dan aksi (nanti server action).
 */
export const skemaSerahTerima = z
  .object({
    pelaksana: z.string().trim().min(1, "Pilih pelaksana perjalanan dinas."),
    kegiatan: z.string().trim().min(1, "Pilih kegiatan."),
    nomorST: z
      .string()
      .trim()
      .min(3, "Nomor surat tugas wajib diisi.")
      .max(60, "Nomor surat tugas maksimal 60 karakter."),
    tujuan: z.string().trim().min(1, "Pilih distrik tujuan."),
    mulai: z.iso.date("Tanggal mulai wajib diisi."),
    selesai: z.iso.date("Tanggal surat tugas berakhir wajib diisi."),
    penyerah: z.string().trim().max(120, "Nama penyerah maksimal 120 karakter."),
  })
  .refine((d) => d.mulai <= d.selesai, {
    path: ["selesai"],
    message: "Tanggal berakhir tidak boleh sebelum tanggal mulai.",
  });

export type InputSerahTerima = z.infer<typeof skemaSerahTerima>;
