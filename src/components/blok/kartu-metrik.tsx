import type { LucideIcon } from "lucide-react";
import { cn } from "cn";
import { Card } from "@/components/ui/card";

export type Metrik = {
  judul: string;
  nilai: string;
  keterangan: string;
  ikon: LucideIcon;
  /**
   * Kelas warna teks untuk angka dan ikon, ditulis utuh agar terbaca Tailwind,
   * mis. "text-status-lengkap". Menandai jenis kartu, bukan baik-buruknya nilai.
   */
  warna: string;
};

/** Baris kartu metrik di puncak dashboard: 1 kolom di ponsel, 2 di tablet, 4 di desktop. */
export function BarisMetrik({ metrik, className }: { metrik: Metrik[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4", className)}>
      {metrik.map((m) => (
        <KartuMetrik key={m.judul} {...m} />
      ))}
    </div>
  );
}

/** Label kecil kapital, ikon garis berwarna, angka besar berwarna, keterangan kecil. */
export function KartuMetrik({ judul, nilai, keterangan, ikon: Ikon, warna }: Metrik) {
  return (
    <Card className="gap-2 px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {judul}
        </h3>
        <Ikon className={cn("size-5 shrink-0", warna)} aria-hidden />
      </div>
      <div className={cn("text-3xl font-semibold tabular-nums", warna)}>{nilai}</div>
      <p className="text-xs text-muted-foreground">{keterangan}</p>
    </Card>
  );
}

/** Angka ringkas dengan penanda warna yang sekaligus menjadi legenda grafik. */
export function MetrikLegenda({
  judul,
  nilai,
  warna,
}: {
  judul: string;
  nilai: string;
  warna: string;
}) {
  return (
    <section className="flex flex-col">
      <div className="mb-1 flex items-center gap-2">
        <span className="size-3 rounded-full" style={{ backgroundColor: warna }} />
        <h3 className="text-sm text-muted-foreground">{judul}</h3>
      </div>
      <div className="pl-5 text-xl font-medium">{nilai}</div>
    </section>
  );
}
