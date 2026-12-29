"use client";

import { FileCheck2 } from "lucide-react";
import { Fragment, useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { Kepatuhan } from "@/components/alur/kepatuhan";
import { LencanaStatus } from "@/components/alur/lencana-status";
import { Linimasa, labelButirEntri } from "@/components/alur/linimasa";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Wadah } from "@/components/wadah";
import { BUTIR_KELENGKAPAN, BUTIR_PEMERIKSAAN } from "@/lib/alur/checklist";
import { infoBerkas } from "@/lib/alur/ringkasan";
import { tampilanLacak } from "@/lib/alur/lacak";
import { entriTerakhir } from "@/lib/alur/status";
import type { Berkas, Tahap } from "@/lib/alur/tipe";
import { formatTanggal } from "@/lib/format";

const JUDUL_PERBAIKAN: Record<Tahap, string> = {
  penerimaan: "Dokumen yang belum dilampirkan",
  ppk: "Catatan perbaikan dari PPK",
  ppspm: "Catatan perbaikan dari PPSPM",
};

/** Kotak perbaikan untuk berkas yang dikembalikan (dari entri riwayat terakhir). */
function KotakPerbaikan({ berkas: b }: { berkas: Berkas }) {
  const kembali = b.status === "dikembalikan" ? entriTerakhir(b) : null;
  if (!kembali) return null;
  const tahap = kembali.tahap ?? "penerimaan";
  const butir = kembali.butir ?? [];
  const catatan = tahap === "ppspm" ? kembali.keterangan : undefined;
  if (butir.length === 0 && !catatan) return null;
  return (
    <div className="rounded-xl bg-status-dikembalikan-latar p-3 text-sm text-status-dikembalikan">
      <p className="font-medium">{JUDUL_PERBAIKAN[tahap]}</p>
      {catatan && <p className="mt-1">{catatan}</p>}
      {butir.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {butir.map((x) => (
            <li key={x.kode}>
              {labelButirEntri(kembali, x.kode)}
              {x.catatan && tahap === "ppk" && `: ${x.catatan}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Kartu ringkas: nomor dan kegiatan, (nama di tampilan tim), status, posisi dan kepatuhan. */
function KartuSPJ({
  berkas: b,
  tampilkanNama,
  onBuka,
}: {
  berkas: Berkas;
  tampilkanNama: boolean;
  onBuka: () => void;
}) {
  const { kalender } = useDataAruna();
  const info = infoBerkas(b, kalender);
  return (
    <li>
      <button
        type="button"
        onClick={onBuka}
        aria-haspopup="dialog"
        className="flex w-full flex-col items-start gap-2 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-ring hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <span className="text-xs text-muted-foreground">
          {b.id} · {b.kegiatan}
        </span>
        {tampilkanNama && <span className="font-medium">{b.pelaksana}</span>}
        <LencanaStatus status={b.status} />
        <span className="text-sm text-muted-foreground">
          Posisi berkas: <b className="text-foreground">{info.posisi}</b> ·{" "}
          <Kepatuhan terlambat={info.terlambat} />
        </span>
      </button>
    </li>
  );
}

/** Rincian SPJ, hanya untuk dilihat. */
function ModalSPJ({
  berkas: b,
  terbuka,
  onTutup,
}: {
  berkas: Berkas | null;
  terbuka: boolean;
  onTutup: () => void;
}) {
  return (
    <Dialog open={terbuka && b !== null} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-3 p-0 sm:max-w-xl">
        {b && <IsiModalSPJ berkas={b} />}
      </DialogContent>
    </Dialog>
  );
}

function IsiModalSPJ({ berkas: b }: { berkas: Berkas }) {
  const { kalender } = useDataAruna();
  const info = infoBerkas(b, kalender);
  const baris: [string, React.ReactNode][] = [
    ["Kegiatan", b.kegiatan],
    ["Pelaksana", b.pelaksana],
    ["Nomor surat tugas", b.nomorST],
    ["Tujuan", b.tujuan],
    ["Masa surat tugas", `${formatTanggal(b.mulai)} – ${formatTanggal(b.selesai)}`],
    ["Posisi berkas", info.posisi],
    ["Kepatuhan", <Kepatuhan key="k" terlambat={info.terlambat} />],
  ];
  return (
    <>
      <DialogHeader className="px-4 pt-4 pr-12">
        <DialogTitle>{b.id}</DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-2">
          <LencanaStatus status={b.status} />
          <span>{b.kegiatan}</span>
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
          {baris.map(([label, nilai]) => (
            <Fragment key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{nilai}</dd>
            </Fragment>
          ))}
        </dl>
        <KotakPerbaikan berkas={b} />
        <section className="flex flex-col gap-2">
          <h3 className="font-medium">Tahapan</h3>
          <Linimasa riwayat={b.riwayat} ringkas />
        </section>
      </div>
    </>
  );
}

export function TampilanLacak() {
  const { data, pengguna } = useDataAruna();
  // Pilihan "Lihat SPJ milik" berlaku untuk pengguna yang memilihnya saja.
  const [pilihan, setPilihan] = useState<{ oleh: string; nilai: string } | null>(null);
  const t = tampilanLacak(pengguna, data, pilihan?.oleh === pengguna.id ? pilihan.nilai : null);
  // Berkas tetap disimpan setelah ditutup agar isi modal tidak hilang saat animasi tutup.
  // Isi modal mengikuti data terbaru dari penyegaran berkala; bila berkasnya keluar dari
  // daftar (mis. baru Selesai), modal tetap terbuka dengan data terakhir.
  const [modal, setModal] = useState<{ berkas: Berkas; terbuka: boolean } | null>(null);
  const berkasModal = t.berkas.find((b) => b.id === modal?.berkas.id) ?? modal?.berkas ?? null;

  return (
    <Wadah className="flex flex-col gap-4 py-6">
      <div>
        <h2 className="text-xl font-medium">Lacak status SPJ perjalanan dinas</h2>
        <p className="text-sm text-muted-foreground">
          Tekan kartu untuk melihat rincian, catatan perbaikan, dan tahapan beserta waktunya.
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
                <KartuSPJ
                  key={b.id}
                  berkas={b}
                  tampilkanNama={t.tampilkanNama}
                  onBuka={() => setModal({ berkas: b, terbuka: true })}
                />
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-sm">
          <div>
            <h3 className="font-medium">Dokumen yang wajib dibawa</h3>
            <p className="text-xs text-muted-foreground">
              Diserahkan ke Subbagian Umum paling lambat 5 hari kerja setelah surat tugas berakhir,
              lalu dicek kelengkapannya. Butir contoh, disesuaikan dengan SOP.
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
      <ModalSPJ
        berkas={berkasModal}
        terbuka={modal?.terbuka ?? false}
        onTutup={() => setModal((m) => m && { ...m, terbuka: false })}
      />
    </Wadah>
  );
}
