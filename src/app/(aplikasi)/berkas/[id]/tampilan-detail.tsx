"use client";

import { ArrowLeft, FileSearch } from "lucide-react";
import Link from "next/link";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { ChecklistKelengkapan, ChecklistPemeriksaan } from "@/components/alur/checklist";
import { IndikatorLangkah } from "@/components/alur/indikator-langkah";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { Kepatuhan } from "@/components/alur/kepatuhan";
import { LencanaStatus } from "@/components/alur/lencana-status";
import { Linimasa } from "@/components/alur/linimasa";
import { Button } from "@/components/ui/button";
import { Wadah } from "@/components/wadah";
import { panelAksi } from "@/lib/alur/aksi";
import { LABEL_MENU } from "@/lib/alur/akses";
import { catatanPPSPMTerbuka } from "@/lib/alur/status";
import { ambilDetailBerkas } from "@/lib/data/kueri";
import { formatTanggal, formatWaktu } from "@/lib/format";
import { CatatanPengendalian } from "./catatan-pengendalian";
import { PanelAksi } from "./panel-aksi";

function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4">
      <h3 className="font-medium">{judul}</h3>
      {children}
    </section>
  );
}

export function TampilanDetail({ id }: { id: string }) {
  const { data, pengguna, kirim, kalender } = useDataAruna();
  const detail = ambilDetailBerkas(data, id, kalender);

  const kembali = (
    <Button
      variant="ghost"
      size="sm"
      className="self-start"
      render={<Link href="/register" />}
      nativeButton={false}
    >
      <ArrowLeft />
      {LABEL_MENU.register}
    </Button>
  );

  if (!detail) {
    return (
      <Wadah className="flex flex-col gap-4 py-6">
        {kembali}
        <KeadaanKosong ikon={FileSearch} pesan={`Berkas ${id} tidak ditemukan.`} />
      </Wadah>
    );
  }

  const { berkas: b, info } = detail;
  const panel = panelAksi(pengguna, b);
  const catatanPPSPM = catatanPPSPMTerbuka(b);
  const infoBaris: [string, React.ReactNode][] = [
    ["Kegiatan", b.kegiatan],
    ["Tim · tujuan", `${b.tim} · ${b.tujuan}`],
    ["Masa surat tugas", `${formatTanggal(b.mulai)} – ${formatTanggal(b.selesai)}`],
    ["Batas pemasukan", formatTanggal(info.batas)],
    ["Diserahkan oleh", b.penyerah],
    ["Diterima oleh", b.penerima],
    ["Pertama diserahkan", formatWaktu(info.diserahkan)],
    ["Kepatuhan", <Kepatuhan key="k" terlambat={info.terlambat} />],
    ["Posisi berkas", info.posisi],
  ];

  return (
    <Wadah className="flex flex-col gap-4 py-6">
      {kembali}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-4">
          <header className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              {b.id} · {b.nomorST}
            </p>
            <h2 className="text-2xl font-medium">{b.pelaksana}</h2>
            <LencanaStatus status={b.status} />
          </header>
          <IndikatorLangkah berkas={b} />
          {info.kembali.penerimaan + info.kembali.ppk + info.kembali.ppspm > 0 && (
            <p className="text-sm text-muted-foreground">
              Dikembalikan: {info.kembali.penerimaan} kali saat pemeriksaan kelengkapan,{" "}
              {info.kembali.ppk} kali oleh PPK, {info.kembali.ppspm} kali oleh PPSPM.
            </p>
          )}
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {infoBaris.map(([label, isi]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd>{isi}</dd>
              </div>
            ))}
          </dl>

          <PanelAksi berkas={b} />

          <Bagian judul="Pemeriksaan kelengkapan oleh Tim Administrasi">
            <ChecklistKelengkapan
              nilai={b.kelengkapan}
              bisaUbah={panel.ubahKelengkapan}
              onPilih={(kode, nilai) => kirim({ jenis: "isiKelengkapan", id: b.id, kode, nilai })}
            />
          </Bagian>

          <Bagian judul="Pemeriksaan dokumen oleh PPK">
            {catatanPPSPM && (
              <div className="my-1 rounded-lg bg-status-ppspm-latar p-3 text-sm text-status-ppspm">
                <p className="font-medium">Catatan PPSPM saat mengembalikan berkas</p>
                <p>{catatanPPSPM}</p>
              </div>
            )}
            <ChecklistPemeriksaan
              nilai={b.pemeriksaan}
              bisaUbah={panel.ubahPemeriksaan}
              onPilih={(kode, nilai) => kirim({ jenis: "isiPemeriksaan", id: b.id, kode, nilai })}
              onCatatan={(kode, catatan) =>
                kirim({ jenis: "isiPemeriksaan", id: b.id, kode, catatan })
              }
            />
          </Bagian>

          {panel.catatanPengendalian && (
            <Bagian judul="Catatan pengendalian">
              <CatatanPengendalian idBerkas={b.id} />
            </Bagian>
          )}
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start">
          <h3 className="font-medium">Riwayat proses</h3>
          <Linimasa riwayat={b.riwayat} />
        </aside>
      </div>
    </Wadah>
  );
}
