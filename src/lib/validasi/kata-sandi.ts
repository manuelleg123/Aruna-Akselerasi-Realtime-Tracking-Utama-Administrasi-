import { z } from "zod";

/** Sama dengan batas bawaan Better Auth (minPasswordLength, maxPasswordLength). */
export const PANJANG_KATA_SANDI = { min: 8, maks: 128 } as const;

/** Form ganti kata sandi, dipakai di peramban dan di server action. */
export const skemaGantiKataSandi = z
  .object({
    sandiLama: z.string().min(1, "Kata sandi lama wajib diisi."),
    sandiBaru: z
      .string()
      .min(PANJANG_KATA_SANDI.min, `Kata sandi baru minimal ${PANJANG_KATA_SANDI.min} karakter.`)
      .max(PANJANG_KATA_SANDI.maks, `Kata sandi baru maksimal ${PANJANG_KATA_SANDI.maks} karakter.`),
    ulangiSandi: z.string().min(1, "Ulangi kata sandi baru."),
  })
  .refine((d) => d.sandiBaru !== d.sandiLama, {
    message: "Kata sandi baru harus berbeda dari kata sandi lama.",
    path: ["sandiBaru"],
  })
  .refine((d) => d.ulangiSandi === d.sandiBaru, {
    message: "Ulangan kata sandi tidak sama.",
    path: ["ulangiSandi"],
  });

export type InputGantiKataSandi = z.infer<typeof skemaGantiKataSandi>;
