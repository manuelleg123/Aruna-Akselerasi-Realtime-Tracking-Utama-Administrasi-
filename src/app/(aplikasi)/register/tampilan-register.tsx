"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Wadah } from "@/components/wadah";
import { LABEL_STATUS } from "@/lib/alur/status";
import { KODE_STATUS, type KodeStatus } from "@/lib/alur/tipe";
import { ambilDaftarBerkas } from "@/lib/data/kueri";
import { KartuRegister } from "./kartu-register";
import { TabelRegister } from "./tabel-register";

export function TampilanRegister({ sekarang }: { sekarang: string }) {
  const { data } = useDataAruna();
  // "/register?perhatian=1" dari tautan "Lihat lebih" di dashboard.
  const params = useSearchParams();
  const [perhatian, setPerhatian] = useState(params.get("perhatian") === "1");
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<KodeStatus | "">("");
  const [kegiatan, setKegiatan] = useState("");
  const [hanyaTerlambat, setHanyaTerlambat] = useState(false);

  const daftar = ambilDaftarBerkas(
    data,
    { cari, status, kegiatan, hanyaTerlambat, perhatian },
    sekarang,
  );

  return (
    <Wadah className="flex flex-col gap-4 py-6">
      <div>
        <h2 className="text-xl font-medium">Register serah terima dan status berkas</h2>
        <p className="text-sm text-muted-foreground">
          Klik baris untuk melihat kelengkapan berkas, hasil pemeriksaan PPK, riwayat proses, dan
          tindakan.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama, nomor berkas, surat tugas, distrik"
            aria-label="Cari berkas"
            className="pl-8"
          />
        </div>
        <NativeSelect
          value={status}
          onChange={(e) => setStatus(e.target.value as KodeStatus | "")}
          aria-label="Filter status"
        >
          <NativeSelectOption value="">Semua status</NativeSelectOption>
          {KODE_STATUS.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {LABEL_STATUS[s]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          value={kegiatan}
          onChange={(e) => setKegiatan(e.target.value)}
          aria-label="Filter kegiatan"
        >
          <NativeSelectOption value="">Semua kegiatan</NativeSelectOption>
          {data.kegiatan.map((k) => (
            <NativeSelectOption key={k} value={k}>
              {k}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox
            checked={hanyaTerlambat}
            onCheckedChange={(v) => setHanyaTerlambat(v === true)}
          />
          Hanya yang melewati batas
        </Label>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={perhatian} onCheckedChange={(v) => setPerhatian(v === true)} />
          Perlu perhatian
        </Label>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {daftar.length} berkas
      </p>
      <div className="md:hidden">
        <KartuRegister data={daftar} />
      </div>
      <Card className="hidden py-0 md:flex">
        <TabelRegister data={daftar} />
      </Card>
    </Wadah>
  );
}
