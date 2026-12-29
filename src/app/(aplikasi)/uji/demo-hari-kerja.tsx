"use client";

import { format, isValid, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { selisihHariKerja, tambahHariKerja } from "@/lib/hari-kerja";

const tampil = (d: Date) => format(d, "EEEE, d MMMM yyyy", { locale: localeId });

/** `hariLibur` dari tabel hari_libur. */
export function DemoHariKerja({ hariIni, hariLibur }: { hariIni: string; hariLibur: readonly string[] }) {
  const [mulai, setMulai] = useState(hariIni);
  const [jumlah, setJumlah] = useState("5");
  const [akhir, setAkhir] = useState(hariIni);

  const tglMulai = parseISO(mulai);
  const tglAkhir = parseISO(akhir);
  const n = Number(jumlah);
  const bisaTambah = isValid(tglMulai) && Number.isInteger(n) && Math.abs(n) <= 1000;
  const bisaSelisih = isValid(tglMulai) && isValid(tglAkhir);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hk-mulai">Tanggal mulai</Label>
            <Input id="hk-mulai" type="date" value={mulai} onChange={(e) => setMulai(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="hk-jumlah">Tambah N hari kerja</Label>
            <Input id="hk-jumlah" type="number" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
          </div>
        </div>
        <p className="text-sm">
          Hasil:{" "}
          <strong>{bisaTambah ? tampil(tambahHariKerja(tglMulai, n, hariLibur)) : "masukan tidak valid"}</strong>
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hk-akhir">Tanggal akhir</Label>
          <Input id="hk-akhir" type="date" value={akhir} onChange={(e) => setAkhir(e.target.value)} />
        </div>
        <p className="text-sm">
          Selisih dari tanggal mulai:{" "}
          <strong>
            {bisaSelisih ? `${selisihHariKerja(tglMulai, tglAkhir, hariLibur)} hari kerja` : "masukan tidak valid"}
          </strong>
        </p>
      </div>

      <p className="text-xs text-muted-foreground md:col-span-2">
        Akhir pekan dan hari libur dilewati. Hari libur dari tabel hari_libur:{" "}
        {hariLibur.join(", ")}.
      </p>
    </div>
  );
}
