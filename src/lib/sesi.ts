import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { HakAkses, KunciMenu } from "@/lib/alur/tipe";
import { auth } from "@/lib/auth";
import {
  keHakAkses,
  keIdentitas,
  pesanKeputusan,
  putuskan,
  type Identitas,
} from "@/lib/data/identitas";
import { prisma } from "@/lib/prisma";

/**
 * Lapisan akses sesi (Data Access Layer). Semua pengecekan login, status
 * pegawai, kewajiban ganti kata sandi, dan hak menu di server lewat sini, di
 * setiap halaman dan server action. Proxy hanya pengecekan cepat cookie.
 *
 * Identitas tidak pernah diambil dari peramban: pengguna, role, tim, dan
 * penunjukan selalu dibaca ulang dari tabel pegawai berdasarkan sesi.
 */
export const ambilSesi = cache(async () => {
  // Cookie dibaca dari cookies(), bukan header permintaan: setelah server
  // action mengganti cookie sesi (ganti kata sandi dengan revokeOtherSessions
  // membuat sesi baru), Next.js memperbarui cookies() untuk render ulang di
  // respons action, tetapi header Cookie masih membawa sesi lama yang sudah
  // dicabut. Tanpa ini, render ulang itu mengira sesi berakhir dan mengirim
  // pengalihan ke /login. Untuk permintaan biasa isinya sama.
  const h = new Headers(await headers());
  const kue = (await cookies()).toString();
  if (kue) h.set("cookie", kue);
  else h.delete("cookie");
  return auth.api.getSession({ headers: h });
});

/** Sesi login menjadi `Identitas` (pegawai, role, tim, penunjukan, admin). */
export const ambilIdentitas = cache(async (): Promise<Identitas> => {
  const sesi = await ambilSesi();
  if (!sesi) return { status: "tanpa-sesi" };
  const pegawai = await prisma.pegawai.findUnique({
    where: { userId: sesi.user.id },
    select: {
      id: true,
      nama: true,
      jabatan: true,
      role: true,
      admin: true,
      aktif: true,
      wajibGantiSandi: true,
      tim: { select: { nama: true } },
      penunjukan: { select: { jabatan: true } },
    },
  });
  return keIdentitas({ username: sesi.user.username ?? null }, pegawai);
});

export const ambilHakAkses = cache(async (): Promise<HakAkses> => {
  return keHakAkses(await prisma.hakAksesMenu.findMany());
});


function denganTujuan(path: string, asal: string) {
  return `${path}?callbackURL=${encodeURIComponent(asal)}`;
}

/**
 * Penjaga halaman. Mengarahkan ke login, halaman akun ditolak, atau halaman
 * ganti kata sandi bila perlu. Bila `menu` diisi, `diizinkan` menyatakan
 * apakah pengguna boleh membuka menu itu; halaman yang tidak diizinkan tidak
 * boleh merender isinya.
 */
export async function wajibHalaman(asal: string, menu?: KunciMenu) {
  const identitas = await ambilIdentitas();
  const hakAkses = await ambilHakAkses();
  const keputusan = putuskan(identitas, hakAkses, menu);
  if (keputusan.jenis === "login") redirect(denganTujuan("/login", asal));
  if (keputusan.jenis === "akun-ditolak") redirect("/akun-ditolak");
  if (keputusan.jenis === "ganti-sandi") redirect(denganTujuan("/ganti-sandi", asal));
  if (identitas.status !== "aktif") redirect(denganTujuan("/login", asal));
  return { identitas, hakAkses, diizinkan: keputusan.jenis === "boleh" };
}

/** Hanya memastikan sudah login, tanpa memeriksa pegawai. Untuk halaman akun. */
export async function wajibLogin(asal: string) {
  const sesi = await ambilSesi();
  if (!sesi) redirect(denganTujuan("/login", asal));
  return sesi;
}

export type HasilPeriksaAksi =
  | { ok: true; identitas: Extract<Identitas, { status: "aktif" }>; hakAkses: HakAkses }
  | { ok: false; pesan: string };

/**
 * Penjaga server action. Server action bisa dipanggil langsung tanpa melewati
 * halaman, jadi setiap action memanggil ini sebelum membaca atau mengubah data.
 */
export async function periksaAksi(menu?: KunciMenu): Promise<HasilPeriksaAksi> {
  const identitas = await ambilIdentitas();
  const hakAkses = await ambilHakAkses();
  const keputusan = putuskan(identitas, hakAkses, menu);
  if (keputusan.jenis === "boleh" && identitas.status === "aktif") {
    return { ok: true, identitas, hakAkses };
  }
  const role = identitas.status === "aktif" ? identitas.pengguna.role : undefined;
  return {
    ok: false,
    pesan: pesanKeputusan(keputusan.jenis === "boleh" ? { jenis: "login" } : keputusan, role),
  };
}
