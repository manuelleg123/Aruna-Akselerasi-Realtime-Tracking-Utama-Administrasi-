"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
import { PILIHAN_PER_HALAMAN } from "@/lib/halaman";
import { KartuRegister } from "./kartu-register";
import { PenomoranHalaman } from "./penomoran-halaman";
import { TabelRegister, useTabelBerkas } from "./tabel-register";

export function TampilanRegister({ sekarang }: { sekarang: string }) {
  const { data, kalender } = useDataAruna();
  // "/register?perhatian=1" dari tautan "Lihat lebih" di dashboard.
  const params = useSearchParams();
  const [perhatian, setPerhatian] = useState(params.get("perhatian") === "1");
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<KodeStatus | "">("");
  const [kegiatan, setKegiatan] = useState("");
  const [hanyaTerlambat, setHanyaTerlambat] = useState(false);

  const daftar = useMemo(
    () =>
      ambilDaftarBerkas(
        data,
        { cari, status, kegiatan, hanyaTerlambat, perhatian },
        sekarang,
        kalender,
      ),
    [data, cari, status, kegiatan, hanyaTerlambat, perhatian, sekarang, kalender],
  );
  // Satu tabel untuk tabel desktop dan kartu ponsel, jadi halamannya selalu sama.
  const table = useTabelBerkas(daftar);

  /** Mengubah saringan selalu kembali ke halaman 1; penyegaran berkala tidak. */
  function saring<T>(ubah: (nilai: T) => void) {
    return (nilai: T) => {
      ubah(nilai);
      table.setPageIndex(0);
    };
  }

  // Bila penyegaran membuat jumlah halaman berkurang, pindah ke halaman terakhir yang ada.
  const indeks = table.state.pagination.pageIndex;
  const terakhir = Math.max(table.getPageCount() - 1, 0);
  useEffect(() => {
    if (indeks > terakhir) table.setPageIndex(terakhir);
  }, [indeks, terakhir, table]);

  const halamanIni = table.getRowModel().rows.map((r) => r.original);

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
            onChange={(e) => saring(setCari)(e.target.value)}
            placeholder="Cari nama, nomor berkas, surat tugas, distrik"
            aria-label="Cari berkas"
            className="pl-8"
          />
        </div>
        <NativeSelect
          value={status}
          onChange={(e) => saring(setStatus)(e.target.value as KodeStatus | "")}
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
          onChange={(e) => saring(setKegiatan)(e.target.value)}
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
            onCheckedChange={(v) => saring(setHanyaTerlambat)(v === true)}
          />
          Hanya yang melewati batas
        </Label>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={perhatian} onCheckedChange={(v) => saring(setPerhatian)(v === true)} />
          Perlu perhatian
        </Label>
      </div>

      <Label className="flex items-center gap-2 self-start font-normal">
        Tampilkan
        <NativeSelect
          size="sm"
          value={table.state.pagination.pageSize}
          onChange={(e) => table.setPagination({ pageIndex: 0, pageSize: Number(e.target.value) })}
          aria-label="Jumlah berkas per halaman"
        >
          {PILIHAN_PER_HALAMAN.map((n) => (
            <NativeSelectOption key={n} value={n}>
              {n}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        berkas per halaman
      </Label>
      <div className="md:hidden">
        <KartuRegister data={halamanIni} />
      </div>
      <Card className="hidden py-0 md:flex">
        <TabelRegister table={table} />
      </Card>
      <PenomoranHalaman table={table} />
    </Wadah>
  );
}
