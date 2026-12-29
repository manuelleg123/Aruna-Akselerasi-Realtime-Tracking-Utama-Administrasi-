"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Library } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useAksiBerkas } from "@/components/aplikasi/aksi-berkas";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { bolehKelolaReferensi } from "@/lib/alur/akses";
import { daftarPelaksana } from "@/lib/alur/lacak";
import { batasPemasukan, hariTerlambat, tanggalWIT } from "@/lib/alur/waktu";
import { formatTanggal, formatWaktu } from "@/lib/format";
import { skemaSerahTerima, type InputSerahTerima } from "@/lib/validasi/serah-terima";

type NamaIsian = keyof InputSerahTerima;

export function FormSerahTerima({ sekarang }: { sekarang: string }) {
  const router = useRouter();
  const { data, pengguna, kalender } = useDataAruna();
  const { jalankan } = useAksiBerkas();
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
    },
  });
  const [mulai, selesai] = useWatch({ control: form.control, name: ["mulai", "selesai"] });

  // Disimpan di server (nomor berkas, penerima, dan waktu ditentukan server), lalu
  // langsung ke detail berkas agar kelengkapan bisa segera diperiksa.
  const simpan = form.handleSubmit(async (input) => {
    const h = await jalankan({ jenis: "serahTerima", input });
    if (h.ok && h.idBerkas) router.push(`/berkas/${h.idBerkas}`);
  });
  const tanggalSah = /^\d{4}-\d{2}-\d{2}$/.test(selesai ?? "");
  const terlambat = tanggalSah ? hariTerlambat(selesai, sekarang, kalender) : 0;

  // Tanpa kegiatan atau distrik tujuan aktif, berkas tidak bisa dicatat.
  const kosong = [
    data.kegiatan.length === 0 && "kegiatan",
    data.distrik.length === 0 && "distrik tujuan",
  ].filter(Boolean);
  if (kosong.length > 0) {
    return (
      <KeadaanKosong
        ikon={Library}
        pesan={`Belum ada ${kosong.join(" dan ")} yang aktif. Datanya perlu ditambahkan dulu oleh Kasubbag Umum atau Administrator di menu Data Referensi.`}
        className="rounded-xl border border-dashed border-border"
      >
        {bolehKelolaReferensi(pengguna) && (
          <Button render={<Link href="/referensi" />} nativeButton={false} variant="outline">
            Buka Data Referensi
          </Button>
        )}
      </KeadaanKosong>
    );
  }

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
    <form noValidate onSubmit={simpan} className="flex flex-col gap-6">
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
        {isian("mulai", "Tanggal mulai", (f) => (
          <Input {...f} type="date" />
        ))}
        {isian("selesai", "Tanggal surat tugas berakhir", (f) => (
          <Input {...f} type="date" />
        ))}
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
            Batas pemasukan: <b>{formatTanggal(batasPemasukan(selesai, kalender))}</b> · Diserahkan sekarang:{" "}
            <b>{formatWaktu(sekarang)}</b> ·{" "}
            {terlambat > 0 ? (
              <span className="font-medium text-destructive">Terlambat {terlambat} hari kerja</span>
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

      <div className="flex flex-col gap-2">
        <Button type="submit" className="self-start" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Menyimpan..." : "Simpan serah terima"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Berkas tercatat berstatus Diterima. Setelah disimpan, detail berkas terbuka untuk
          memeriksa kelengkapannya.
        </p>
      </div>
    </form>
  );
}
