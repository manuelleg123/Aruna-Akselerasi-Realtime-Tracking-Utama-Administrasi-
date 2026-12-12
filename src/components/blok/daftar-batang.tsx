import { formatAngka } from "@/lib/format";

export type BarisBatang = {
  label: string;
  nilai: number;
  /** Warna CSS, sebaiknya token, mis. "var(--status-lengkap)". */
  warna: string;
};

/**
 * Batang horizontal berlabel untuk kategori dengan nama panjang (status,
 * butir checklist). Label tetap terbaca di ponsel, tidak seperti sumbu X
 * grafik batang tegak.
 */
export function DaftarBatang({
  data,
  judul,
  kosong = "Belum ada data.",
}: {
  data: BarisBatang[];
  /** Nama grafik untuk pembaca layar. */
  judul: string;
  kosong?: string;
}) {
  const maks = Math.max(1, ...data.map((d) => d.nilai));
  if (data.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{kosong}</p>;
  }
  return (
    <ul aria-label={judul} className="flex flex-col gap-2.5">
      {data.map((d) => (
        <li
          key={d.label}
          className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_2.5rem]"
        >
          <span className="leading-tight">{d.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span
              className="block h-full rounded-full"
              style={{ width: `${(d.nilai / maks) * 100}%`, backgroundColor: d.warna }}
            />
          </span>
          <span className="text-right font-medium tabular-nums">{formatAngka(d.nilai)}</span>
        </li>
      ))}
    </ul>
  );
}
