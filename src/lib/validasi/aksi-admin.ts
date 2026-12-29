import { z } from "zod";
import { JABATAN } from "@/lib/alur/akses";
import { MENU_DIATUR, ROLE, TIM } from "@/lib/alur/tipe";
import { usernameSah } from "@/lib/username";
import { skemaPengguna } from "./pengguna";

/** Id pengguna = id pegawai di database. */
const id = z.string().regex(/^\d+$/, "Pengguna tidak valid.");

export const skemaUsername = z
  .string()
  .trim()
  .toLowerCase()
  .refine(usernameSah, "Username 3-30 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.");

/**
 * Masukan server action Panel Admin (Tahap 5). Pelaku tidak pernah diambil
 * dari peramban; kolom lain dibuang.
 */
export const skemaAksiAdmin = z.discriminatedUnion("jenis", [
  z.object({
    jenis: z.literal("tambahPengguna"),
    input: skemaPengguna,
    /** Bagian email BPS sebelum "@". */
    username: skemaUsername,
  }),
  z.object({ jenis: z.literal("ubahRole"), id, role: z.enum(ROLE) }),
  z.object({ jenis: z.literal("ubahTim"), id, tim: z.union([z.enum(TIM), z.literal("")]) }),
  z.object({ jenis: z.literal("tunjuk"), jabatan: z.enum(JABATAN), id: id.nullable() }),
  z.object({ jenis: z.literal("tunjukAdmin"), id }),
  z.object({ jenis: z.literal("lepasAdmin"), id }),
  z.object({
    jenis: z.literal("ubahAkses"),
    role: z.enum(ROLE),
    menu: z.enum([...MENU_DIATUR, "admin"]),
    boleh: z.boolean(),
  }),
  z.object({ jenis: z.literal("resetSandi"), id }),
  z.object({ jenis: z.literal("nonaktifkan"), id }),
  z.object({ jenis: z.literal("aktifkan"), id }),
]);

export type AksiAdmin = z.infer<typeof skemaAksiAdmin>;

/** Domain email BPS untuk akun baru (keputusan desain nomor 12). */
export const DOMAIN_EMAIL = "bps.go.id";
