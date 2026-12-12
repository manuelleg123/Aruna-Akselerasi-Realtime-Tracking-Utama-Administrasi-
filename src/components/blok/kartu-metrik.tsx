import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "cn";
import { formatPersen } from "@/lib/format";

export type Metrik = {
  judul: string;
  nilai: string;
  /** Perubahan relatif dibanding periode sebelumnya, mis. 0,08 = naik 8%. null = tidak bisa dibandingkan. */
  perubahan: number | null;
  keterangan: string;
};

/** Baris metrik di puncak dashboard: 1 kolom di HP, 2 di sm, 4 di lg. */
export function BarisMetrik({ metrik, className }: { metrik: Metrik[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-6 py-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {metrik.map((m) => (
        <KartuMetrik key={m.judul} {...m} />
      ))}
    </div>
  );
}

export function KartuMetrik({ judul, nilai, perubahan, keterangan }: Metrik) {
  return (
    <section className="flex flex-col">
      <h2 className="mb-1 text-sm text-muted-foreground">{judul}</h2>
      <div className="flex items-center gap-2">
        <span className="text-xl font-medium">{nilai}</span>
        {perubahan !== null && <IndikatorPerubahan perubahan={perubahan} />}
      </div>
      <div className="text-xs text-muted-foreground">{keterangan}</div>
    </section>
  );
}

function IndikatorPerubahan({ perubahan }: { perubahan: number }) {
  if (perubahan === 0) {
    return (
      <span className="rounded-sm bg-muted px-1 py-0.5 text-xs text-muted-foreground">
        0%<span className="sr-only"> tidak berubah</span>
      </span>
    );
  }
  const naik = perubahan > 0;
  const Ikon = naik ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "flex items-center gap-0.5 rounded-sm px-1 py-0.5 text-xs",
        naik ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
      )}
    >
      {naik ? "+" : ""}
      {formatPersen(perubahan)}
      <Ikon className="size-3" />
      <span className="sr-only">{naik ? "naik" : "turun"}</span>
    </span>
  );
}

/** Angka ringkas dengan kotak warna yang sekaligus menjadi legenda grafik. */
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
        <span className="size-3 rounded-sm" style={{ backgroundColor: warna }} />
        <h3 className="text-sm text-muted-foreground">{judul}</h3>
      </div>
      <div className="pl-5 text-xl font-medium">{nilai}</div>
    </section>
  );
}
