"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ambilIdentitas } from "@/lib/sesi";
import { skemaGantiKataSandi, type InputGantiKataSandi } from "@/lib/validasi/kata-sandi";

export type HasilGantiSandi =
  | { ok: true }
  | {
      ok: false;
      pesan: string;
      galat?: Partial<Record<keyof InputGantiKataSandi, string[]>>;
    };

/**
 * Mengganti kata sandi akun yang login, mengakhiri sesi lain, lalu mencabut
 * tanda wajib ganti kata sandi. Tanda itu hanya dicabut di sini, setelah
 * Better Auth berhasil mengganti kata sandinya.
 */
export async function gantiKataSandi(input: unknown): Promise<HasilGantiSandi> {
  // Boleh untuk pegawai aktif yang masih wajib ganti kata sandi; tidak memeriksa menu.
  const identitas = await ambilIdentitas();
  if (identitas.status === "tanpa-sesi") {
    return { ok: false, pesan: "Sesi berakhir. Silakan login ulang." };
  }
  if (identitas.status === "ditolak") {
    return { ok: false, pesan: "Akun ini tidak bisa dipakai. Hubungi Administrator." };
  }

  const hasil = skemaGantiKataSandi.safeParse(input);
  if (!hasil.success) {
    return {
      ok: false,
      pesan: "Data ditolak oleh validasi server.",
      galat: z.flattenError(hasil.error).fieldErrors,
    };
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: hasil.data.sandiLama,
        newPassword: hasil.data.sandiBaru,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (e) {
    if (isAPIError(e) && e.body?.code === "INVALID_PASSWORD") {
      return {
        ok: false,
        pesan: "Kata sandi lama salah.",
        galat: { sandiLama: ["Kata sandi lama salah."] },
      };
    }
    if (isAPIError(e)) {
      return { ok: false, pesan: e.body?.message ?? "Kata sandi gagal diganti." };
    }
    throw e;
  }

  await prisma.pegawai.update({
    where: { id: identitas.pegawaiId },
    data: { wajibGantiSandi: false },
  });
  return { ok: true };
}
