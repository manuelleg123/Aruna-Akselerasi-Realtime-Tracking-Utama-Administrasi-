"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { ChecklistKelengkapan } from "@/components/alur/checklist";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  kelengkapanKosong,
  kelengkapanKurang,
  kelengkapanLengkap,
} from "@/lib/alur/checklist";
import { daftarPelaksana } from "@/lib/alur/lacak";
import { batasPemasukan, hariTerlambat, tanggalWIT } from "@/lib/alur/waktu";
import { formatTanggal, formatWaktu } from "@/lib/format";
import { skemaSerahTerima, type InputSerahTerima } from "@/lib/validasi/serah-terima";

type NamaIsian = Exclude<keyof InputSerahTerima, "kelengkapan">;

export function FormSerahTerima({ sekarang }: { sekarang: string }) {
  const router = useRouter();
  const { data, pengguna, kirim } = useDataAruna();
  const pelaksana = daftarPelaksana(data);
  const hariIni = tanggalWIT(sekarang);

  const form = useForm<InputSerahTerima>({
    resolver: zodResolver(skemaSerahTerima),
    defaultValues: {
      pelaksana: pelaksana[0]?.nama ?? "",
      kegiatan: data.kegiatan[0] ?? "",
      nomorST: "",
      tujuan: data.distrik[0] ?? "",
      mulai: hariIni,
      selesai: hariIni,
      penyerah: "",
      kelengkapan: kelengkapanKosong(),
    },
  });
  const [mulai, selesai, kelengkapan] = useWatch({
    control: form.control,
    name: ["mulai", "selesai", "kelengkapan"],
  });

  const simpan = (hasil: "terima" | "kembalikan") =>
    form.handleSubmit((input) => {
      const h = kirim({ jenis: "serahTerima", hasil, input });
      if (h.ok && h.idBerkas) router.push(`/berkas/${h.idBerkas}`);
    })();

  const bolehTerima = kelengkapanLengkap(kelengkapan);
  const bolehKembalikan = kelengkapanKurang(kelengkapan);
  const tanggalSah = /^\d{4}-\d{2}-\d{2}$/.test(selesai ?? "");
  const terlambat = tanggalSah ? hariTerlambat(selesai, sekarang) : 0;

  const isian = (
    name: NamaIsian,
    label: string,
    kontrol: (field: object, invalid: boolean) => React.ReactNode,
  ) => (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          {kontrol({ ...field, id: name, "aria-invalid": fieldState.invalid }, fieldState.invalid)}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {isian("pelaksana", "Pelaksana perjalanan dinas", (f) => (
          <NativeSelect {...f} className="w-full">
            {pelaksana.map((p) => (
              <NativeSelectOption key={p.nama} value={p.nama}>
                {p.nama}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
        {isian("kegiatan", "Kegiatan", (f) => (
          <NativeSelect {...f} className="w-full">
            {data.kegiatan.map((k) => (
              <NativeSelectOption key={k} value={k}>
                {k}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
        {isian("nomorST", "Nomor surat tugas", (f) => (
          <Input {...f} placeholder="mis. 145/ST/XII/2026" />
        ))}
        {isian("tujuan", "Distrik tujuan", (f) => (
          <NativeSelect {...f} className="w-full">
            {data.distrik.map((d) => (
              <NativeSelectOption key={d} value={d}>
                {d}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
        {isian("mulai", "Tanggal mulai", (f) => <Input {...f} type="date" />)}
        {isian("selesai", "Tanggal surat tugas berakhir", (f) => <Input {...f} type="date" />)}
        {isian("penyerah", "Diserahkan oleh", (f) => (
          <Input {...f} placeholder="Kosongkan bila pelaksana sendiri" />
        ))}
        <Field>
          <FieldLabel htmlFor="penerima">Diterima oleh</FieldLabel>
          <Input id="penerima" readOnly value={`${pengguna.nama} (${pengguna.jabatan})`} />
        </Field>
      </div>

      <p className="rounded-xl bg-muted/60 px-4 py-3 text-sm" aria-live="polite">
        {tanggalSah ? (
          <>
            Batas pemasukan: <b>{formatTanggal(batasPemasukan(selesai))}</b> · Diserahkan sekarang:{" "}
            <b>{formatWaktu(sekarang)}</b> ·{" "}
            {terlambat > 0 ? (
              <span className="font-medium text-destructive">
                Terlambat {terlambat} hari kerja
              </span>
            ) : (
              <span className="font-medium text-success">Tepat waktu</span>
            )}
            {mulai && mulai > selesai && (
              <span className="font-medium text-destructive">
                {" "}
                · Tanggal mulai setelah tanggal berakhir
              </span>
            )}
          </>
        ) : (
          "Isi tanggal surat tugas berakhir."
        )}
      </p>

      <section className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4">
        <h3 className="font-medium">Kelengkapan berkas</h3>
        <p className="text-sm text-muted-foreground">
          Cek keberadaan setiap dokumen. Kebenaran isinya diperiksa PPK pada tahap berikutnya.
        </p>
        <ChecklistKelengkapan
          nilai={kelengkapan}
          bisaUbah
          // Tulis per butir agar klik beruntun tidak memakai nilai lama.
          onPilih={(kode, nilai) =>
            form.setValue(`kelengkapan.${kode}`, nilai, { shouldDirty: true })
          }
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" disabled={!bolehTerima} onClick={() => simpan("terima")}>
            Terima berkas
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!bolehKembalikan}
            onClick={() => simpan("kembalikan")}
          >
            Catat dan kembalikan, berkas belum lengkap
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {bolehTerima
            ? "Berkas lengkap dan akan diteruskan ke PPK untuk pemeriksaan dokumen."
            : bolehKembalikan
              ? "Serah terima tetap tercatat (untuk kepatuhan batas waktu), lalu berkas dikembalikan dengan daftar kekurangannya."
              : "Cek semua butir terlebih dahulu."}
        </p>
      </section>
    </form>
  );
}
