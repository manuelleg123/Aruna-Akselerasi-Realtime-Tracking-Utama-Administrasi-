"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { IsianSandi } from "@/components/isian-sandi";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { keluarSetelahGantiSandi } from "@/lib/keluar";
import { alamatLoginSetelahGantiSandi } from "@/lib/tujuan-aman";
import { skemaGantiKataSandi, type InputGantiKataSandi } from "@/lib/validasi/kata-sandi";
import { gantiKataSandi } from "./actions";

const ISIAN: {
  nama: keyof InputGantiKataSandi;
  label: string;
  autoComplete: string;
  placeholder?: string;
}[] = [
  { nama: "sandiLama", label: "Kata sandi lama", autoComplete: "current-password" },
  {
    nama: "sandiBaru",
    label: "Kata sandi baru",
    autoComplete: "new-password",
    placeholder: "Minimal 8 karakter",
  },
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
 *
 * Dipakai di halaman /ganti-sandi (tombol simpan selebar kartu) dan di modal
 * dari menu profil (`onBatal` diisi: tombol Batal dan Simpan di kanan bawah).
 * `onMenyimpan` memberi tahu modal agar tidak bisa ditutup selama menyimpan.
 */
export function FormGantiSandi({
  tujuan,
  onBatal,
  onMenyimpan,
}: {
  tujuan: string;
  onBatal?: () => void;
  onMenyimpan?: (menyimpan: boolean) => void;
}) {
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
      // Pesan per isian sudah tampil di bawah isiannya; pesan umum hanya bila tidak ada.
      if (!hasil.galat) setGalat(hasil.pesan);
      for (const [nama, pesan] of Object.entries(hasil.galat ?? {})) {
        if (pesan?.[0])
          form.setError(
            nama as keyof InputGantiKataSandi,
            { message: pesan[0] },
            { shouldFocus: true },
          );
      }
      return;
    }
    setBerpindah(true);
    // Kata sandi sudah berganti: walaupun logout gagal, tetap ke /login.
    await keluarSetelahGantiSandi(alamatLoginSetelahGantiSandi(tujuan));
  }
  const menyimpan = form.formState.isSubmitting || berpindah;
  useEffect(() => onMenyimpan?.(menyimpan), [menyimpan, onMenyimpan]);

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
                <IsianSandi
                  {...field}
                  id={isian.nama}
                  placeholder={isian.placeholder}
                  autoComplete={isian.autoComplete}
                  aria-invalid={fieldState.invalid}
                  className="h-10"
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
        {onBatal ? (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onBatal}
              disabled={menyimpan}
            >
              Batal
            </Button>
            <Button type="submit" size="lg" disabled={menyimpan}>
              {menyimpan ? "Menyimpan..." : "Simpan kata sandi baru"}
            </Button>
          </div>
        ) : (
          <Button type="submit" size="lg" disabled={menyimpan}>
            {menyimpan ? "Menyimpan..." : "Simpan kata sandi baru"}
          </Button>
        )}
      </FieldGroup>
    </form>
  );
}
