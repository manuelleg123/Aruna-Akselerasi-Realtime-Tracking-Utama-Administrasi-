import {
  CalendarDays,
  CircleCheck,
  Clock,
  FileCheck2,
  ListChecks,
  PieChart,
  Undo2,
} from "lucide-react";
import { Suspense } from "react";
import { BatangProgres } from "@/components/blok/batang-progres";
import { GrafikBatang } from "@/components/blok/grafik-batang";
import { JudulBlok } from "@/components/blok/judul-blok";
import { BarisMetrik, MetrikLegenda } from "@/components/blok/kartu-metrik";
import { PemilihRentangTanggal } from "@/components/blok/pemilih-rentang-tanggal";
import { SetengahDonat } from "@/components/blok/setengah-donat";
import { Badge } from "@/components/ui/badge";
import { Wadah } from "@/components/wadah";
import { formatAngka } from "@/lib/format";
import { wajibLogin } from "@/lib/sesi";
import {
  ambilDataDashboard,
  bacaRentang,
  KETEPATAN_CONTOH,
  STATUS_SPJ_CONTOH,
} from "./data";

export default function HalamanDashboard({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense
      fallback={
        <Wadah className="py-6 text-sm text-muted-foreground">Memuat dashboard...</Wadah>
      }
    >
      <IsiDashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function IsiDashboard({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  await wajibLogin("/dashboard");
  const rentang = bacaRentang(await searchParams);
  const data = await ambilDataDashboard(rentang);

  return (
    <div>
      <Wadah className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">Data contoh</Badge>
          Kegiatan dibaca dari tabel dummy; status dan ketepatan waktu SPJ masih angka statis.
        </p>
        <PemilihRentangTanggal dari={rentang.dari} sampai={rentang.sampai} />
      </Wadah>

      <Wadah className="border-b border-border">
        <BarisMetrik metrik={data.metrik} />
      </Wadah>

      <div className="grid grid-cols-1 divide-y divide-border border-b border-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        <Wadah className="py-4 lg:col-span-2">
          <section className="flex h-full flex-col gap-2">
            <JudulBlok judul="Kegiatan per minggu" ikon={CalendarDays} />
            <div className="flex flex-wrap">
              <div className="my-4 flex w-52 shrink-0 flex-col justify-center gap-6">
                <MetrikLegenda
                  judul="Rata-rata per minggu"
                  nilai={data.rataRataMingguan.toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                  warna="var(--chart-1)"
                />
                <MetrikLegenda
                  judul="Minggu tersibuk"
                  nilai={
                    data.mingguTersibuk
                      ? `${data.mingguTersibuk.minggu} (${formatAngka(data.mingguTersibuk.kegiatan)})`
                      : "-"
                  }
                  warna="var(--chart-2)"
                />
              </div>
              <div className="relative h-80 min-w-[18rem] flex-1">
                <GrafikBatang
                  data={data.grafikMingguan}
                  kunciX="minggu"
                  seri={[{ kunci: "kegiatan", label: "Kegiatan", warna: "var(--chart-1)" }]}
                />
              </div>
            </div>
          </section>
        </Wadah>
        <Wadah className="py-4">
          <section className="flex h-full flex-col gap-2">
            <JudulBlok judul="Status SPJ" ikon={PieChart} />
            <div className="flex-1 py-4">
              <SetengahDonat data={STATUS_SPJ_CONTOH} judulTotal="Total SPJ aktif" />
            </div>
          </section>
        </Wadah>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border border-b border-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <Wadah className="py-4">
          <section className="flex h-full flex-col gap-2">
            <JudulBlok judul="Ketepatan waktu pemeriksaan" ikon={FileCheck2} />
            <div className="my-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="flex flex-col justify-center">
                <div className="text-xs text-muted-foreground">Berkas diperiksa</div>
                <div className="text-2xl font-medium">
                  {formatAngka(KETEPATAN_CONTOH.jumlahBerkas)} SPJ
                </div>
              </div>
              <BatangProgres
                label="Tepat waktu"
                rasio={KETEPATAN_CONTOH.tepatWaktu}
                warna="var(--chart-3)"
                ikon={CircleCheck}
              />
              <BatangProgres
                label="Terlambat"
                rasio={KETEPATAN_CONTOH.terlambat}
                warna="var(--chart-4)"
                ikon={Clock}
              />
              <BatangProgres
                label="Dikembalikan"
                rasio={KETEPATAN_CONTOH.dikembalikan}
                warna="var(--chart-5)"
                ikon={Undo2}
              />
            </div>
          </section>
        </Wadah>
        <Wadah className="py-4">
          <section className="flex h-full flex-col gap-2">
            <JudulBlok judul="Kegiatan terbaru" ikon={ListChecks} />
            {data.terbaru.length === 0 ? (
              <p className="my-4 text-sm text-muted-foreground">
                Tidak ada kegiatan pada periode ini.
              </p>
            ) : (
              <ul className="my-2 divide-y divide-border">
                {data.terbaru.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                    <span className="text-sm">{k.nama}</span>
                    <span className="text-xs text-muted-foreground">{k.tanggal}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Wadah>
      </div>
    </div>
  );
}
