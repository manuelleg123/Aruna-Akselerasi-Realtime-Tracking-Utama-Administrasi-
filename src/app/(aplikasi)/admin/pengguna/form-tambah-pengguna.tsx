"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { LABEL_ROLE } from "@/lib/alur/akses";
import { ROLE, TIM } from "@/lib/alur/tipe";
import { skemaPengguna, type InputPengguna } from "@/lib/validasi/pengguna";

export function FormTambahPengguna() {
  const { kirim } = useDataAruna();
  const form = useForm<InputPengguna>({
    resolver: zodResolver(skemaPengguna),
    defaultValues: { nama: "", jabatan: "", role: "pelaksana", tim: "" },
  });

  const simpan = form.handleSubmit((input) => {
    const hasil = kirim({ jenis: "tambahPengguna", input });
    if (hasil.ok) {
      form.reset();
      return;
    }
    const kolom = hasil.pesan.startsWith("Role Pimpinan")
      ? "role"
      : hasil.pesan.startsWith("Pengguna dengan nama")
        ? "nama"
        : null;
    if (kolom) form.setError(kolom, { message: hasil.pesan });
  });

  return (
    <form noValidate onSubmit={simpan} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Controller
          name="nama"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="nama">Nama lengkap dan gelar</FieldLabel>
              <Input
                {...field}
                id="nama"
                aria-invalid={fieldState.invalid}
                placeholder="mis. Yohanes Kambu, S.Tr.Stat."
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="jabatan"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="jabatan">Jabatan</FieldLabel>
              <Input
                {...field}
                id="jabatan"
                aria-invalid={fieldState.invalid}
                placeholder="mis. Pelaksana, Tim Produksi"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="role"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="role">Role</FieldLabel>
              <NativeSelect {...field} id="role" aria-invalid={fieldState.invalid} className="w-full">
                {ROLE.map((r) => (
                  <NativeSelectOption key={r} value={r}>
                    {LABEL_ROLE[r]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="tim"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="tim">Tim</FieldLabel>
              <NativeSelect {...field} id="tim" aria-invalid={fieldState.invalid} className="w-full">
                <NativeSelectOption value="">Tidak ada</NativeSelectOption>
                {TIM.map((t) => (
                  <NativeSelectOption key={t} value={t}>
                    {t}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Wajib untuk Pelaksana dan PJ kegiatan.</FieldDescription>
              )}
            </Field>
          )}
        />
      </div>
      <Button type="submit" className="self-start">
        Tambah pengguna
      </Button>
    </form>
  );
}
