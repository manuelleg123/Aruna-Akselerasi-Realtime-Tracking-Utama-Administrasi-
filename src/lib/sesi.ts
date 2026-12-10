import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import type { Peran } from "@/lib/peran";

/**
 * Lapisan akses sesi (Data Access Layer). Semua pengecekan login dan peran
 * di server lewat sini, bukan hanya mengandalkan proxy.
 */
export const ambilSesi = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Arahkan ke halaman login bila belum login. `asal` = path untuk kembali. */
export async function wajibLogin(asal: string) {
  const sesi = await ambilSesi();
  if (!sesi) {
    redirect(`/login?callbackURL=${encodeURIComponent(asal)}`);
  }
  return sesi;
}

export function punyaPeran(
  sesi: { user: { role?: string | null } },
  ...peran: Peran[]
): boolean {
  return peran.includes(sesi.user.role as Peran);
}
