import { z } from "zod";
import { ROLE, TIM } from "@/lib/alur/tipe";

/**
 * Form tambah pengguna. Dipakai form (klien) dan aksi (nanti server action).
 * Administrator bukan pilihan role: diberikan lewat Penunjukan Pejabat.
 */
export const skemaPengguna = z
  .object({
    nama: z
      .string()
      .trim()
      .min(3, "Nama minimal 3 karakter.")
      .max(120, "Nama maksimal 120 karakter."),
    jabatan: z
      .string()
      .trim()
      .min(2, "Jabatan wajib diisi.")
      .max(120, "Jabatan maksimal 120 karakter."),
    role: z.enum(ROLE, "Pilih role."),
    tim: z.union([z.enum(TIM), z.literal("")]),
  })
  .refine((d) => !(["pelaksana", "pj"].includes(d.role) && !d.tim), {
    path: ["tim"],
    message: "Tim wajib diisi untuk Pelaksana dan Penanggung jawab kegiatan.",
  });

export type InputPengguna = z.infer<typeof skemaPengguna>;
