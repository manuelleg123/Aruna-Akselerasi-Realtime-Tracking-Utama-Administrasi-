"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { tujuanSetelahMasuk } from "@/lib/tujuan-aman";

const skemaLogin = z.object({
  username: z.string().trim().min(1, "Username wajib diisi."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

type InputLogin = z.infer<typeof skemaLogin>;


export function FormLogin() {
  const router = useRouter();
  // /login dan /ganti-sandi bukan tujuan setelah masuk: diganti /dashboard.
  const tujuan = tujuanSetelahMasuk(useSearchParams().get("callbackURL"));
  const [galat, setGalat] = useState<string | null>(null);

  const form = useForm<InputLogin>({
    resolver: zodResolver(skemaLogin),
    defaultValues: { username: "", password: "" },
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
    router.push(tujuan);
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(kirim)} noValidate>
      <FieldGroup>
        <Controller
          name="username"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="username">Username</FieldLabel>
              <Input {...field} id="username" autoComplete="username" aria-invalid={fieldState.invalid} />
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
              <Input
                {...field}
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {galat && (
          <p role="alert" className="text-sm text-destructive">
            {galat}
          </p>
        )}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Memproses..." : "Masuk"}
        </Button>
      </FieldGroup>
    </form>
  );
}
