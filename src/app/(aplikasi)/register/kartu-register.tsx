import Link from "next/link";
import { Kepatuhan } from "@/components/alur/kepatuhan";
import { LencanaStatus } from "@/components/alur/lencana-status";
import type { BerkasDenganInfo } from "@/lib/data/kueri";
import { formatTanggal, formatWaktu } from "@/lib/format";

/** Register dalam bentuk kartu untuk layar kecil (tabel terlalu lebar di ponsel), halaman yang sama dengan tabel. */
export function KartuRegister({ data }: { data: BerkasDenganInfo[] }) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada berkas yang cocok.</p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {data.map(({ berkas: b, info }) => (
        <li key={b.id}>
          <Link
            href={`/berkas/${b.id}`}
            className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3 text-sm hover:bg-muted/50"
          >
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{b.id}</span>
              <LencanaStatus status={b.status} />
            </span>
            <span>
              <span className="block font-medium">{b.pelaksana}</span>
              <span className="block text-xs text-muted-foreground">
                Tim {b.tim} · {b.kegiatan} · {b.tujuan}
              </span>
            </span>
            <span className="text-xs text-muted-foreground">
              ST berakhir {formatTanggal(b.selesai)} · Diserahkan {formatWaktu(info.diserahkan)}
            </span>
            <span className="flex flex-wrap justify-between gap-2 text-xs">
              <Kepatuhan terlambat={info.terlambat} />
              <span className="text-muted-foreground">Posisi: {info.posisi}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
