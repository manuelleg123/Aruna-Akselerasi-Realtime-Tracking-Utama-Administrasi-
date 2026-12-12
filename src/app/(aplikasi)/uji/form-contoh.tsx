"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { skemaContoh, type InputContoh } from "@/lib/validasi/contoh";
import { tambahContoh, type HasilTambahContoh } from "./actions";

export function FormContoh() {
  const [pesan, setPesan] = useState<{ ok: boolean; teks: string } | null>(null);

  const form = useForm<InputContoh>({
    resolver: zodResolver(skemaContoh),
    defaultValues: { nama: "", tanggal: "" },
  });

  function tanganiHasil(hasil: HasilTambahContoh) {
    if (hasil.ok) {
      form.reset();
      setPesan({ ok: true, teks: "Data tersimpan." });
      return;
    }
    setPesan({ ok: false, teks: hasil.pesan });
    for (const [kolom, daftar] of Object.entries(hasil.galat ?? {})) {
      if (daftar?.[0]) {
        form.setError(kolom as keyof InputContoh, { message: daftar[0] });
      }
    }
  }

  async function kirim(data: InputContoh) {
    setPesan(null);
    tanganiHasil(await tambahContoh(data));
  }

  // Untuk membuktikan validasi server: kirim apa adanya tanpa validasi klien.
  async function kirimTanpaValidasiKlien() {
    setPesan(null);
    form.clearErrors();
    tanganiHasil(await tambahContoh(form.getValues()));
  }

  return (
    <form onSubmit={form.handleSubmit(kirim)} noValidate>
      <FieldGroup>
        <Controller
          name="nama"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="nama">Nama kegiatan</FieldLabel>
              <Input {...field} id="nama" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="tanggal"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="tanggal">Tanggal</FieldLabel>
              <Input {...field} id="tanggal" type="date" aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {pesan && (
          <p
            role={pesan.ok ? "status" : "alert"}
            className={pesan.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"}
          >
            {pesan.teks}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Menyimpan..." : "Tambah"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={form.formState.isSubmitting}
            onClick={kirimTanpaValidasiKlien}
          >
            Kirim tanpa validasi klien
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
