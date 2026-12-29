import { format } from "date-fns";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Wadah } from "@/components/wadah";
import { ambilKalender } from "@/lib/data/basis-data";
import { prisma } from "@/lib/prisma";
import { KartuAksesDitolak } from "@/components/aplikasi/wajib-akses";
import { menuDiizinkan } from "@/lib/alur/akses";
import { wajibHalaman } from "@/lib/sesi";
import { DemoHariKerja } from "./demo-hari-kerja";
import { FormContoh } from "./form-contoh";
import { GrafikContoh } from "./grafik-contoh";
import { TabelContoh } from "./tabel-contoh";
import type { BarisContoh } from "./tipe";

export default function HalamanUji() {
  return (
    <Wadah className="max-w-5xl py-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat halaman uji...</p>}>
        <IsiUji />
      </Suspense>
    </Wadah>
  );
}

const formatDicatat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jayapura",
});

async function ambilData(): Promise<BarisContoh[]> {
  const baris = await prisma.contoh.findMany({ orderBy: { tanggal: "desc" } });
  return baris.map((b) => ({
    id: b.id,
    nama: b.nama,
    // Kolom DATE dibaca sebagai UTC tengah malam; ambil bagian tanggalnya saja.
    tanggal: b.tanggal.toISOString().slice(0, 10),
    dicatat: formatDicatat.format(b.createdAt),
  }));
}

async function IsiUji() {
  // Halaman uji hanya untuk Administrator (menu Panel Admin).
  const { identitas, hakAkses, diizinkan } = await wajibHalaman("/uji", "admin");
  if (!diizinkan) {
    return (
      <KartuAksesDitolak
        menu="admin"
        role={identitas.pengguna.role}
        pertama={menuDiizinkan(identitas.pengguna, hakAkses)[0]}
      />
    );
  }
  const [data, kalender] = await Promise.all([ambilData(), ambilKalender()]);
  const hariIni = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Setiap kartu membuktikan satu paket bekerja. Semua data di sini dummy.
      </p>

      <Bagian
        judul="Prisma + MySQL dan TanStack Table"
        paket={["prisma", "@tanstack/react-table"]}
        keterangan={`${data.length} baris dibaca dari tabel contoh. Klik judul kolom untuk mengurutkan.`}
      >
        <TabelContoh data={data} />
      </Bagian>

      <div className="grid gap-6 md:grid-cols-2">
        <Bagian
          judul="React Hook Form + Zod"
          paket={["react-hook-form", "zod"]}
          keterangan="Validasi di klien dan di server memakai skema yang sama."
        >
          <FormContoh />
        </Bagian>

        <Bagian
          judul="Recharts"
          paket={["recharts"]}
          keterangan="Jumlah kegiatan dummy per minggu."
        >
          <GrafikContoh data={data} />
        </Bagian>
      </div>

      <Bagian
        judul="date-fns: hari kerja"
        paket={["date-fns"]}
        keterangan="Menambah N hari kerja dan menghitung selisih hari kerja (Senin sampai Jumat)."
      >
        <DemoHariKerja hariIni={hariIni} hariLibur={kalender.hariLibur} />
      </Bagian>

      <p className="text-xs text-muted-foreground">
        Seluruh halaman memakai komponen shadcn/ui (Card, Table, Input, Button, Field, Badge)
        dengan Tailwind CSS.
      </p>
    </div>
  );
}

function Bagian({
  judul,
  paket,
  keterangan,
  children,
}: {
  judul: string;
  paket: string[];
  keterangan: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {judul}
          {paket.map((p) => (
            <Badge key={p} variant="outline">
              {p}
            </Badge>
          ))}
        </CardTitle>
        <CardDescription>{keterangan}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
