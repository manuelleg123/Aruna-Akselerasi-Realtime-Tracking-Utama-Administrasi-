"use client";

import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarCheck,
  ChartBarStacked,
  ClipboardX,
  FileCheck2,
  ListChecks,
  Timer,
} from "lucide-react";
import Link from "next/link";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
import { LencanaStatus, warnaStatus } from "@/components/alur/lencana-status";
import { DaftarBatang } from "@/components/blok/daftar-batang";
import { JudulBlok } from "@/components/blok/judul-blok";
import { BarisMetrik, type Metrik } from "@/components/blok/kartu-metrik";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  BATAS_PERHATIAN_DASHBOARD,
  KONDISI_AWAL_LOLOS_PERTAMA,
  TARGET_LOLOS_PERTAMA,
  type RingkasanDashboard,
} from "@/lib/alur/ringkasan";
import { LABEL_STATUS } from "@/lib/alur/status";
import type { LamaTahap } from "@/lib/alur/tahap";
import { formatPersen, formatRasio, formatWaktu } from "@/lib/format";
import { LamaProsesTahap } from "./lama-proses-tahap";

const persen1 = (r: number) =>
  `${(r * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;

/**
 * Dashboard. Ringkasan, lama proses, dan batas tahap dihitung di server dari
 * database (src/lib/data/basis-data.ts); peramban hanya menampilkannya.
 */
export function TampilanDashboard({
  sekarang,
  ringkasan: r,
  lamaTahap,
  batasTahap,
  batasPemasukan,
}: {
  sekarang: string;
  ringkasan: RingkasanDashboard;
  lamaTahap: LamaTahap[];
  batasTahap: { label: string; batas: number }[];
  /** Batas pemasukan SPJ dalam hari kerja, dari tabel batas_waktu. */
  batasPemasukan: number;
}) {
  const { data, pengguna } = useDataAruna();
  const bisaBukaDetail = bolehBuka(pengguna, data.hakAkses, "register");

  const metrik: Metrik[] = [
    {
      judul: "Lolos pemeriksaan PPK pertama",
      nilai: formatRasio(r.lolosPertama.jumlah, r.lolosPertama.dari),
      keterangan: `${r.lolosPertama.jumlah} dari ${r.lolosPertama.dari} berkas · kondisi awal ${persen1(KONDISI_AWAL_LOLOS_PERTAMA)}, target ${formatPersen(TARGET_LOLOS_PERTAMA)}`,
      ikon: BadgeCheck,
      warna: "text-status-lengkap",
    },
    {
      judul: "Berkas lengkap saat diserahkan",
      nilai: formatRasio(r.lengkapSaatDiserahkan.jumlah, r.lengkapSaatDiserahkan.dari),
      keterangan: `Hasil pemeriksaan kelengkapan pertama, ${r.lengkapSaatDiserahkan.dari - r.lengkapSaatDiserahkan.jumlah} dari ${r.lengkapSaatDiserahkan.dari} berkas dikembalikan`,
      ikon: FileCheck2,
      warna: "text-status-diterima",
    },
    {
      judul: `Diserahkan dalam ${batasPemasukan} hari kerja`,
      nilai: formatRasio(r.tepatWaktu.jumlah, r.tepatWaktu.dari),
      keterangan: `${r.tepatWaktu.dari - r.tepatWaktu.jumlah} berkas melewati batas pemasukan`,
      ikon: CalendarCheck,
      warna: "text-status-diperiksa",
    },
    {
      judul: "Rata-rata lama penyelesaian",
      nilai:
        r.rataLamaPenyelesaian.nilai === null
          ? "–"
          : `${r.rataLamaPenyelesaian.nilai.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} hari kerja`,
      keterangan: `Dari diserahkan sampai lolos pemeriksaan PPK, ${r.rataLamaPenyelesaian.jumlahBerkas} berkas`,
      ikon: Timer,
      warna: "text-status-ulang",
    },
  ];

  const tampil = r.perhatian.slice(0, BATAS_PERHATIAN_DASHBOARD);
  const sisa = r.perhatian.length - tampil.length;

  return (
    <Wadah className="flex flex-col gap-4 py-6">
      <BarisMetrik metrik={metrik} />

      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-xl font-medium text-balance">
            {r.perhatian.length
              ? `${r.perhatian.length} berkas perlu ditindaklanjuti`
              : "Semua berkas bergerak sesuai alur"}
          </h2>
          <Badge variant="outline">Data contoh</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Per {formatWaktu(sekarang)} WIT. {r.berkasBerjalan} berkas masih berjalan dari{" "}
          {r.totalBerkas} berkas yang tercatat serah terimanya.
        </p>
      </div>

      {/* Kedua kotak sejajar di desktop: sel grid meregang, kartu mengisi tinggi sel. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="gap-3 px-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <JudulBlok judul="Perlu perhatian" ikon={BellRing} />
            {sisa > 0 && bisaBukaDetail && (
              <Link
                href="/register?perhatian=1"
                className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-status-diterima hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Lihat lebih
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
          {tampil.length === 0 ? (
            <KeadaanKosong pesan="Tidak ada berkas yang tertahan." />
          ) : (
            <ul className="divide-y divide-border">
              {tampil.map(({ berkas: b, alasan }) => {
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
                        className={`${kelas} -mx-2 rounded-lg px-2 hover:bg-muted`}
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
          {sisa > 0 && !bisaBukaDetail && (
            <p className="text-sm text-muted-foreground">dan {sisa} berkas lainnya</p>
          )}
          <p className="mt-auto text-xs text-muted-foreground">
            Urut dari yang paling lama tertahan. Berkas masuk daftar bila lama di tahapnya, dihitung
            sejak masuk tahap itu, melebihi batas:{" "}
            {batasTahap.map((t) => `${t.label} ${t.batas} HK`).join(", ")}.
          </p>
        </Card>

        <Card className="gap-4 px-4 lg:col-span-2">
          <JudulBlok judul="Berkas per status" ikon={ChartBarStacked} />
          <DaftarBatang
            judul="Jumlah berkas per status"
            data={r.perStatus.map((s) => ({
              label: LABEL_STATUS[s.status],
              nilai: s.jumlah,
              warna: warnaStatus(s.status),
            }))}
          />
        </Card>
      </div>

      <LamaProsesTahap data={lamaTahap} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="gap-4 px-4">
          <JudulBlok
            judul="Kekurangan berkas tersering saat pemeriksaan kelengkapan"
            ikon={ClipboardX}
          />
          <DaftarBatang
            judul="Kekurangan berkas tersering"
            data={r.kekuranganTersering.map((k) => ({
              label: k.label,
              nilai: k.jumlah,
              warna: "var(--status-ulang)",
            }))}
          />
        </Card>
        <Card className="gap-2 px-4">
          <JudulBlok judul="Progres per kegiatan" ikon={ListChecks} />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kegiatan</TableHead>
                <TableHead className="text-right">Berkas</TableHead>
                <TableHead className="text-right">Lolos PPK</TableHead>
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
                    {k.lolosPPK}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({formatRasio(k.lolosPPK, k.berkas)})
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{k.dikembalikan}</TableCell>
                  <TableCell className="text-right tabular-nums">{k.terlambat}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </Wadah>
  );
}
