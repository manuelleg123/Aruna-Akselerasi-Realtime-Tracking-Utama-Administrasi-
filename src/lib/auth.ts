import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { alasanTolak, PESAN_TOLAK } from "@/lib/data/identitas";
import { prisma } from "@/lib/prisma";
import { POLA_USERNAME } from "@/lib/username";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  emailAndPassword: {
    enabled: true,
    // Akun dibuat oleh admin (atau lewat seed), bukan daftar mandiri.
    disableSignUp: true,
  },
  // Login hanya lewat username; endpoint login email dimatikan. Pengguna juga
  // tidak boleh mengubah nama, username, atau data akunnya sendiri
  // (/update-user) dan tidak boleh menebak username yang terdaftar
  // (/is-username-available). Data akun diubah Administrator (Tahap 5).
  disabledPaths: ["/sign-in/email", "/update-user", "/is-username-available"],
  databaseHooks: {
    session: {
      create: {
        // Akun yang tidak terhubung ke pegawai aktif tidak mendapat sesi baru
        // (login, juga sesi baru setelah ganti kata sandi). Sesi lama tetap
        // ditolak di server oleh src/lib/sesi.ts.
        async before(session) {
          const pegawai = await prisma.pegawai.findUnique({
            where: { userId: session.userId },
            select: { aktif: true },
          });
          const alasan = alasanTolak(pegawai);
          if (alasan) {
            throw APIError.from("FORBIDDEN", { message: PESAN_TOLAK[alasan], code: "AKUN_DITOLAK" });
          }
        },
      },
    },
  },
  // Role, tim, dan penunjukan disimpan di tabel pegawai, bukan di user.
  plugins: [
    // Tanda hubung di username diizinkan, lihat src/lib/username.ts.
    username({ usernameValidator: (u) => POLA_USERNAME.test(u) }),
    // nextCookies harus menjadi plugin terakhir.
    nextCookies(),
  ],
});

export type Sesi = typeof auth.$Infer.Session;
