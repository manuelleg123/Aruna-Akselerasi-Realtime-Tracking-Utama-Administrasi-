"use client";

import { BellRing, ChartBarStacked, ClipboardX, ListChecks } from "lucide-react";
import Link from "next/link";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { LencanaStatus, warnaStatus } from "@/components/alur/lencana-status";
import { DaftarBatang } from "@/components/blok/daftar-batang";
import { JudulBlok } from "@/components/blok/judul-blok";
import { BarisMetrik, type Metrik } from "@/components/blok/kartu-metrik";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Wadah } from "@/components/wadah";
import { bolehBuka } from "@/lib/alur/akses";
import {
  AMBANG_PERHATIAN,
  KONDISI_AWAL_LOLOS_PERTAMA,
  TARGET_LOLOS_PERTAMA,
} from "@/lib/alur/ringkasan";
import { LABEL_STATUS } from "@/lib/alur/status";
import { ambilDataDashboard } from "@/lib/data/kueri";
import { formatPersen, formatRasio, formatWaktu } from "@/lib/format";

const persen1 = (r: number) =>
  `${(r * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;

export function TampilanDashboard({ sekarang }: { sekarang: string }) {
  const { data, pengguna } = useDataAruna();
  const r = ambilDataDashboard(data, sekarang);
  const bisaBukaDetail = bolehBuka(pengguna.role, data.hakAkses, "register");

  const metrik: Metrik[] = [
    {
      judul: "Lolos pemeriksaan PPK pertama",
      nilai: formatRasio(r.lolosPertama.jumlah, r.lolosPertama.dari),
      perubahan: null,
      keterangan: `${r.lolosPertama.jumlah} dari ${r.lolosPertama.dari} berkas · kondisi awal ${persen1(KONDISI_AWAL_LOLOS_PERTAMA)}, target ${formatPersen(TARGET_LOLOS_PERTAMA)}`,
    },
    {
      judul: "Berkas lengkap saat diserahkan",
      nilai: formatRasio(r.lengkapSaatDiserahkan.jumlah, r.lengkapSaatDiserahkan.dari),
      perubahan: null,
      keterangan: `${r.lengkapSaatDiserahkan.dari - r.lengkapSaatDiserahkan.jumlah} berkas dikembalikan saat penerimaan`,
    },
    {
      judul: "Diserahkan dalam 5 hari kerja",
      nilai: formatRasio(r.tepatWaktu.jumlah, r.tepatWaktu.dari),
      perubahan: null,
      keterangan: `${r.tepatWaktu.dari - r.tepatWaktu.jumlah} berkas melewati batas pemasukan`,
    },
    {
      judul: "Rata-rata lama penyelesaian",
      nilai:
        r.rataLamaPenyelesaian.nilai === null
          ? "–"
          : `${r.rataLamaPenyelesaian.nilai.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hari kerja`,
      perubahan: null,
      keterangan: `Dari diserahkan sampai lengkap, ${r.rataLamaPenyelesaian.jumlahBerkas} berkas`,
    },
  ];

  return (
    <div>
      <Wadah className="flex flex-wrap items-end justify-between gap-3 border-b border-border py-4">
        <div>
          <h2 className="text-xl font-medium text-balance">
            {r.perhatian.length
              ? `${r.perhatian.length} berkas perlu ditindaklanjuti`
              : "Semua berkas bergerak sesuai alur"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Per {formatWaktu(sekarang)} WIT. {r.berkasBerjalan} berkas masih berjalan dari{" "}
            {r.totalBerkas} berkas yang tercatat serah terimanya.
          </p>
        </div>
        <Badge variant="outline">Data contoh</Badge>
      </Wadah>

      <Wadah className="border-b border-border">
        <BarisMetrik metrik={metrik} />
      </Wadah>

      <div className="grid grid-cols-1 divide-y divide-border border-b border-border lg:grid-cols-5 lg:divide-x lg:divide-y-0">
        <Wadah className="py-4 lg:col-span-3">
          <section className="flex flex-col gap-3">
            <JudulBlok judul="Perlu perhatian" ikon={BellRing} />
            {r.perhatian.length === 0 ? (
              <KeadaanKosong pesan="Tidak ada berkas yang tertahan." />
            ) : (
              <ul className="max-h-[30rem] divide-y divide-border overflow-y-auto pr-1">
                {r.perhatian.map(({ berkas: b, alasan }) => {
                  const isi = (
                    <>
                      <span className="min-w-0">
                        <span className="block font-medium">{b.pelaksana}</span>
                        <span className="block text-xs text-muted-foreground">
                          {b.id} · {b.kegiatan}
                        </span>
                        <span className="block text-xs font-medium text-destructive">{alasan}</span>
                      </span>
                      <LencanaStatus status={b.status} />
                    </>
                  );
                  const kelas = "flex items-center justify-between gap-3 py-2.5 text-sm";
                  return (
                    <li key={b.id}>
                      {bisaBukaDetail ? (
                        <Link
                          href={`/berkas/${b.id}`}
                          className={`${kelas} -mx-2 rounded-md px-2 hover:bg-muted`}
                        >
                          {isi}
                        </Link>
                      ) : (
                        <div className={kelas}>{isi}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              Ambang contoh: {AMBANG_PERHATIAN.pengelola} hari kerja di pengelola atau PPK,{" "}
              {AMBANG_PERHATIAN.pelaksana} hari kerja di pelaksana. Standar waktu resmi ditetapkan
              pada jangka menengah dari data ini.
            </p>
          </section>
        </Wadah>
        <Wadah className="py-4 lg:col-span-2">
          <section className="flex flex-col gap-4">
            <JudulBlok judul="Berkas per status" ikon={ChartBarStacked} />
            <DaftarBatang
              judul="Jumlah berkas per status"
              data={r.perStatus.map((s) => ({
                label: LABEL_STATUS[s.status],
                nilai: s.jumlah,
                warna: warnaStatus(s.status),
              }))}
            />
          </section>
        </Wadah>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border border-b border-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <Wadah className="py-4">
          <section className="flex flex-col gap-4">
            <JudulBlok judul="Kekurangan berkas tersering saat penerimaan" ikon={ClipboardX} />
            <DaftarBatang
              judul="Kekurangan berkas tersering"
              data={r.kekuranganTersering.map((k) => ({
                label: k.label,
                nilai: k.jumlah,
                warna: "var(--status-ulang)",
              }))}
            />
          </section>
        </Wadah>
        <Wadah className="py-4">
          <section className="flex flex-col gap-2">
            <JudulBlok judul="Progres per kegiatan" ikon={ListChecks} />
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kegiatan</TableHead>
                  <TableHead className="text-right">Berkas</TableHead>
                  <TableHead className="text-right">Lengkap</TableHead>
                  <TableHead className="text-right">Dikembalikan</TableHead>
                  <TableHead className="text-right">Terlambat diserahkan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {r.perKegiatan.map((k) => (
                  <TableRow key={k.kegiatan}>
                    <TableCell className="whitespace-normal">{k.kegiatan}</TableCell>
                    <TableCell className="text-right tabular-nums">{k.berkas}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {k.lengkap}{" "}
                      <span className="text-xs text-muted-foreground">
                        ({formatRasio(k.lengkap, k.berkas)})
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{k.dikembalikan}</TableCell>
                    <TableCell className="text-right tabular-nums">{k.terlambat}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </Wadah>
      </div>
    </div>
  );
}
