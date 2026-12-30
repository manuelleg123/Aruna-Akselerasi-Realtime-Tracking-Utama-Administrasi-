"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { IsianSandi } from "@/components/isian-sandi";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { tujuanSetelahMasuk } from "@/lib/tujuan-aman";

const skemaLogin = z.object({
  username: z.string().trim().min(1, "Username wajib diisi."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
  rememberMe: z.boolean(),
});

type InputLogin = z.infer<typeof skemaLogin>;

/**
 * Form login. "Ingat saya" bawaannya tidak dicentang: sesi berakhir saat
 * peramban ditutup (cookie tanpa tanggal kedaluwarsa), lebih aman di komputer
 * yang dipakai bersama. Nilainya selalu dikirim, karena bila dikosongkan
 * Better Auth menganggapnya dicentang.
 */
export function FormLogin() {
  // /login dan /ganti-sandi bukan tujuan setelah masuk: diganti alamat awal "/".
  const [berpindah, setBerpindah] = useState(false);
  const tujuan = tujuanSetelahMasuk(useSearchParams().get("callbackURL"));
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<InputLogin>({
    resolver: zodResolver(skemaLogin),
    defaultValues: { username: "", password: "", rememberMe: false },
  });

  async function kirim(data: InputLogin) {
    setGalat(null);
    const { error } = await authClient.signIn.username(data);
    if (error) {
      // 403: akun tidak terhubung ke pegawai aktif (hook di src/lib/auth.ts).
      setGalat(
        error.status === 403 && error.message
          ? error.message
          : error.status === 429
            ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."
            : "Username atau kata sandi salah.",
      );
      return;
    }
    // Muat ulang penuh, bukan router.push: alamat awal "/" selalu mengalihkan,
    // dan peramban bisa mengulang pengalihan lama yang tersimpan (mis. ke
    // /login dari sesi yang sudah berakhir). Lihat README, "Setelah ganti kata sandi".
    setBerpindah(true);
    window.location.assign(tujuan);
  }
  const memproses = form.formState.isSubmitting || berpindah;

  return (
    <form onSubmit={form.handleSubmit(kirim)} noValidate>
      <FieldGroup>
        <Controller
          name="username"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <Input
                {...field}
                id="username"
                placeholder="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={fieldState.invalid}
                className="h-10"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
              <IsianSandi
                {...field}
                id="password"
                placeholder="kata sandi"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
                className="h-10"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="rememberMe"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id="ingat-saya"
                name={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
                inputRef={field.ref}
              />
              <FieldLabel htmlFor="ingat-saya" className="font-normal">
                Ingat saya
              </FieldLabel>
            </Field>
          )}
        />
        {galat && (
          <p role="alert" className="text-sm text-destructive">
            {galat}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={memproses}
          className="h-11 bg-linear-to-r from-masuk-awal to-masuk-akhir text-base text-primary-foreground shadow-md hover:opacity-90"
        >
          <LogIn aria-hidden />
          {memproses ? "Memproses..." : "Masuk"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Lupa kata sandi? Hubungi Administrator.
        </p>
      </FieldGroup>
    </form>
  );
}
