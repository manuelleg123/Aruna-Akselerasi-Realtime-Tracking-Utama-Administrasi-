import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { PERAN_BAWAAN } from "@/lib/peran";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  emailAndPassword: {
    enabled: true,
    // Akun dibuat oleh admin (atau lewat seed), bukan daftar mandiri.
    disableSignUp: true,
  },
  // Login hanya lewat username; endpoint login email dimatikan.
  disabledPaths: ["/sign-in/email"],
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: PERAN_BAWAAN,
        // Pengguna tidak boleh mengisi perannya sendiri.
        input: false,
      },
    },
  },
  // nextCookies harus menjadi plugin terakhir.
  plugins: [username(), nextCookies()],
});

export type Sesi = typeof auth.$Infer.Session;
