import { cn } from "cn";
import { labelButirKelengkapan, labelButirPemeriksaan } from "@/lib/alur/checklist";
import { labelEntri } from "@/lib/alur/status";
import type { EntriRiwayat } from "@/lib/alur/tipe";
import { formatWaktu } from "@/lib/format";

/** Label butir dalam entri pengembalian, sesuai asal pengembaliannya. */
export function labelButirEntri(entri: EntriRiwayat, kode: string): string {
  return entri.tahap === "penerimaan" ? labelButirKelengkapan(kode) : labelButirPemeriksaan(kode);
}

/**
 * Riwayat proses berkas, terbaru di atas. `ringkas` hanya menampilkan judul
 * dan waktu (dipakai di kartu Lacak SPJ).
 */
export function Linimasa({ riwayat, ringkas = false }: { riwayat: EntriRiwayat[]; ringkas?: boolean }) {
  const daftar = (ringkas ? riwayat.filter((e) => e.jenis !== "catatan") : riwayat)
    .slice()
    .reverse();
  return (
    <ol className="ml-1.5 border-l-2 border-border">
      {daftar.map((e, n) => (
        <li key={`${e.waktu}-${n}`} className="relative pb-3.5 pl-5 text-sm last:pb-0">
          <span
            aria-hidden
            className={cn(
              "absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-background",
              e.jenis === "catatan" ? "bg-muted-foreground" : "bg-primary",
            )}
          />
          <span className="font-medium">{labelEntri(e)}</span>{" "}
          <span className="text-xs text-muted-foreground">
            {formatWaktu(e.waktu)}
            {!ringkas && ` · ${e.oleh}`}
          </span>
          {!ringkas && e.keterangan && <p>{e.keterangan}</p>}
          {!ringkas && e.butir && e.butir.length > 0 && (
            <ul className="my-1 list-disc pl-5">
              {e.butir.map((b) => (
                <li key={b.kode}>
                  {labelButirEntri(e, b.kode)}
                  {b.catatan && `: ${b.catatan}`}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
