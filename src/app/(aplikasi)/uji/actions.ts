"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { periksaAksi } from "@/lib/sesi";
import { skemaContoh, type InputContoh } from "@/lib/validasi/contoh";

export type HasilTambahContoh =
  | { ok: true }
  | {
      ok: false;
      pesan: string;
      galat?: Partial<Record<keyof InputContoh, string[]>>;
    };

export async function tambahContoh(input: unknown): Promise<HasilTambahContoh> {
  // Server action bisa dipanggil langsung, jadi sesi, status pegawai, ganti
  // kata sandi, dan hak menu diperiksa ulang di sini.
  const periksa = await periksaAksi("admin");
  if (!periksa.ok) return { ok: false, pesan: periksa.pesan };

  // Validasi ulang di server dengan skema yang sama seperti di form.
  const hasil = skemaContoh.safeParse(input);
  if (!hasil.success) {
    return {
      ok: false,
      pesan: "Data ditolak oleh validasi server.",
      galat: z.flattenError(hasil.error).fieldErrors,
    };
  }

  await prisma.contoh.create({
    data: {
      nama: hasil.data.nama,
      // "yyyy-MM-dd" diurai sebagai UTC tengah malam, cocok untuk kolom DATE.
      tanggal: new Date(hasil.data.tanggal),
    },
  });

  refresh();
  return { ok: true };
}
