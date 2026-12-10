import { z } from "zod";

// Dipakai bersama oleh form (klien) dan server action (server).
export const skemaContoh = z.object({
  nama: z
    .string()
    .trim()
    .min(3, "Nama minimal 3 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  tanggal: z.iso.date("Tanggal wajib diisi dengan format yang benar."),
});

export type InputContoh = z.infer<typeof skemaContoh>;
