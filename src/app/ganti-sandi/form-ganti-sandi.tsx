"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { skemaGantiKataSandi, type InputGantiKataSandi } from "@/lib/validasi/kata-sandi";
import { gantiKataSandi } from "./actions";

const ISIAN: { nama: keyof InputGantiKataSandi; label: string; autoComplete: string }[] = [
  { nama: "sandiLama", label: "Kata sandi lama", autoComplete: "current-password" },
  { nama: "sandiBaru", label: "Kata sandi baru", autoComplete: "new-password" },
  { nama: "ulangiSandi", label: "Ulangi kata sandi baru", autoComplete: "new-password" },
];

export function FormGantiSandi({ tujuan }: { tujuan: string }) {
  const router = useRouter();
  const [galat, setGalat] = useState<string | null>(null);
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
    router.push(tujuan);
    router.refresh();
  }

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
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Menyimpan..." : "Simpan kata sandi baru"}
        </Button>
      </FieldGroup>
    </form>
  );
}
