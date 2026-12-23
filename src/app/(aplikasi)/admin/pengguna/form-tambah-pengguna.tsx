"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { LABEL_ROLE } from "@/lib/alur/akses";
import { ROLE, TIM } from "@/lib/alur/tipe";
import { skemaPengguna, type InputPengguna } from "@/lib/validasi/pengguna";

const KOSONG: InputPengguna = { nama: "", jabatan: "", role: "pelaksana", tim: "" };

/**
 * Tombol "Tambahkan User" dan modal berisi form tambah pengguna. Isian
 * dikosongkan setiap kali modal dibuka. Berhasil: modal tertutup dan muncul
 * toast. Gagal: modal tetap terbuka dengan pesan di kolom terkait.
 */
export function TambahPengguna() {
  const [terbuka, setTerbuka] = useState(false);
  const { kirim } = useDataAruna();
  const form = useForm<InputPengguna>({
    resolver: zodResolver(skemaPengguna),
    defaultValues: KOSONG,
  });

  const ubahTerbuka = (buka: boolean) => {
    if (buka) form.reset(KOSONG);
    setTerbuka(buka);
  };

  const simpan = form.handleSubmit((input) => {
    const hasil = kirim({ jenis: "tambahPengguna", input });
    if (hasil.ok) {
      setTerbuka(false);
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
    <Dialog open={terbuka} onOpenChange={ubahTerbuka}>
      <DialogTrigger render={<Button />}>
        <Plus />
        Tambahkan User
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambahkan User</DialogTitle>
          <DialogDescription>
            Administrator tidak ada di pilihan role, tunjuk lewat Penunjukan Pejabat.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={simpan} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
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
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Batal</DialogClose>
            <Button type="submit">Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
