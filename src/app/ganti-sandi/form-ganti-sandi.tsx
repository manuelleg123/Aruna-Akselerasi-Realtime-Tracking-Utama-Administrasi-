"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { keluarSetelahGantiSandi } from "@/lib/keluar";
import { alamatLoginSetelahGantiSandi } from "@/lib/tujuan-aman";
import { skemaGantiKataSandi, type InputGantiKataSandi } from "@/lib/validasi/kata-sandi";
import { gantiKataSandi } from "./actions";

const ISIAN: { nama: keyof InputGantiKataSandi; label: string; autoComplete: string }[] = [
  { nama: "sandiLama", label: "Kata sandi lama", autoComplete: "current-password" },
  { nama: "sandiBaru", label: "Kata sandi baru", autoComplete: "new-password" },
  { nama: "ulangiSandi", label: "Ulangi kata sandi baru", autoComplete: "new-password" },
];

/**
 * Form ganti kata sandi. Setelah berhasil, pengguna dikeluarkan dari peramban
 * lalu dibawa ke /login dengan muat ulang penuh dan pemberitahuan berhasil;
 * `tujuan` (halaman yang semula dibuka) ikut dibawa sebagai callbackURL.
 *
 * Bukan `router.push(tujuan)`: dengan Cache Components, peramban menyimpan
 * halaman tujuan yang pernah dibuka bersama pengalihan lamanya ke
 * /ganti-sandi, sehingga navigasi di sisi klien memicu pengalihan itu lagi dan
 * pengguna kembali ke form ini (lihat README, "Setelah ganti kata sandi").
 * Logout juga bukan di server action: `revokeOtherSessions` membuat sesi
 * baru, sedangkan header permintaan action masih membawa sesi lama.
 */
export function FormGantiSandi({ tujuan }: { tujuan: string }) {
  const [galat, setGalat] = useState<string | null>(null);
  // Tetap `true` sampai halaman berpindah, agar tombol tidak bisa ditekan lagi.
  const [berpindah, setBerpindah] = useState(false);
  const form = useForm<InputGantiKataSandi>({
    resolver: zodResolver(skemaGantiKataSandi),
    defaultValues: { sandiLama: "", sandiBaru: "", ulangiSandi: "" },
  });

  async function kirim(data: InputGantiKataSandi) {
    setGalat(null);
    const hasil = await gantiKataSandi(data);
    if (!hasil.ok) {
      setGalat(hasil.pesan);
      for (const [nama, pesan] of Object.entries(hasil.galat ?? {})) {
        if (pesan?.[0]) form.setError(nama as keyof InputGantiKataSandi, { message: pesan[0] });
      }
      return;
    }
    setBerpindah(true);
    // Kata sandi sudah berganti: walaupun logout gagal, tetap ke /login.
    await keluarSetelahGantiSandi(alamatLoginSetelahGantiSandi(tujuan));
  }
  const menyimpan = form.formState.isSubmitting || berpindah;

  return (
    <form onSubmit={form.handleSubmit(kirim)} noValidate>
      <FieldGroup>
        {ISIAN.map((isian) => (
          <Controller
            key={isian.nama}
            name={isian.nama}
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={isian.nama}>{isian.label}</FieldLabel>
                <Input
                  {...field}
                  id={isian.nama}
                  type="password"
                  autoComplete={isian.autoComplete}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        ))}
        {galat && (
          <p role="alert" className="text-sm text-destructive">
            {galat}
          </p>
        )}
        <Button type="submit" disabled={menyimpan}>
          {menyimpan ? "Menyimpan..." : "Simpan kata sandi baru"}
        </Button>
      </FieldGroup>
    </form>
  );
}
