"use client";

import { FileCheck2 } from "lucide-react";
import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { Kepatuhan } from "@/components/alur/kepatuhan";
import { LencanaStatus } from "@/components/alur/lencana-status";
import { Linimasa, labelButirEntri } from "@/components/alur/linimasa";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Wadah } from "@/components/wadah";
import { BUTIR_KELENGKAPAN, BUTIR_PEMERIKSAAN } from "@/lib/alur/checklist";
import { infoBerkas } from "@/lib/alur/ringkasan";
import { tampilanLacak } from "@/lib/alur/lacak";
import { entriTerakhir } from "@/lib/alur/status";
import type { Berkas } from "@/lib/alur/tipe";

function KartuSPJ({ berkas: b, tampilkanNama }: { berkas: Berkas; tampilkanNama: boolean }) {
  const info = infoBerkas(b);
  const terakhir = entriTerakhir(b);
  const kembali = b.status === "dikembalikan" ? terakhir : null;

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border p-4">
      <p className="text-xs text-muted-foreground">
        {b.id} · {b.kegiatan}
      </p>
      {tampilkanNama && <p className="font-medium">{b.pelaksana}</p>}
      <LencanaStatus status={b.status} />
      <p className="text-sm text-muted-foreground">
        Posisi berkas: <b className="text-foreground">{info.posisi}</b> ·{" "}
        <Kepatuhan terlambat={info.terlambat} />
      </p>
      {kembali?.butir && kembali.butir.length > 0 && (
        <div className="rounded-lg bg-status-dikembalikan-latar p-3 text-sm text-status-dikembalikan">
          <p className="font-medium">
            {kembali.tahap === "penerimaan"
              ? "Dokumen yang belum dilampirkan"
              : "Catatan perbaikan dari PPK"}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {kembali.butir.map((x) => (
              <li key={x.kode}>
                {labelButirEntri(kembali, x.kode)}
                {x.catatan && kembali.tahap !== "penerimaan" && `: ${x.catatan}`}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-1">
        <Linimasa riwayat={b.riwayat} ringkas />
      </div>
    </li>
  );
}

export function TampilanLacak() {
  const { data, pengguna } = useDataAruna();
  // Pilihan "Lihat SPJ milik" berlaku untuk pengguna yang memilihnya saja.
  const [pilihan, setPilihan] = useState<{ oleh: string; nilai: string } | null>(null);
  const t = tampilanLacak(pengguna, data, pilihan?.oleh === pengguna.id ? pilihan.nilai : null);

  return (
    <Wadah className="flex flex-col gap-4 py-6">
      <div>
        <h2 className="text-xl font-medium">Lacak status SPJ perjalanan dinas</h2>
        <p className="text-sm text-muted-foreground">
          Posisi berkas, tahapan beserta waktunya, dan catatan perbaikan.
          {pengguna.role === "pj"
            ? " Tampilan tim memuat SPJ yang sudah Selesai."
            : " SPJ berstatus Selesai tidak ditampilkan."}
        </p>
      </div>

      {t.pilihan && (
        <Label className="flex flex-wrap items-center gap-2 font-normal">
          Lihat SPJ milik
          <NativeSelect
            value={t.nilaiTerpilih}
            onChange={(e) => setPilihan({ oleh: pengguna.id, nilai: e.target.value })}
            className="w-full sm:w-80"
          >
            {t.pilihan.map((p) => (
              <NativeSelectOption key={p.nilai} value={p.nilai}>
                {p.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Label>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
        <section aria-labelledby="judul-lacak" className="flex flex-col gap-3">
          <h3 id="judul-lacak" className="font-medium">
            {t.judul}
          </h3>
          {t.berkas.length === 0 ? (
            <KeadaanKosong
              ikon={FileCheck2}
              pesan="Tidak ada SPJ yang sedang berjalan."
              className="rounded-xl border border-dashed border-border"
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {t.berkas.map((b) => (
                <KartuSPJ key={b.id} berkas={b} tampilkanNama={t.tampilkanNama} />
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4 rounded-xl border border-border p-4 text-sm">
          <div>
            <h3 className="font-medium">Dokumen yang wajib dibawa</h3>
            <p className="text-xs text-muted-foreground">
              Dicek kelengkapannya saat serah terima, paling lambat 5 hari kerja setelah surat
              tugas berakhir. Butir contoh, disesuaikan dengan SOP.
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {BUTIR_KELENGKAPAN.map((b) => (
                <li key={b.kode}>{b.label}</li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="font-medium">Yang diperiksa PPK</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {BUTIR_PEMERIKSAAN.map((b) => (
                <li key={b.kode}>{b.label}</li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </Wadah>
  );
}
