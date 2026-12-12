import { cn } from "cn";
import { LANGKAH, langkahTercapai } from "@/lib/alur/status";
import type { Berkas } from "@/lib/alur/tipe";

/** Indikator 5 langkah alur berkas. */
export function IndikatorLangkah({ berkas }: { berkas: Berkas }) {
  const tercapai = langkahTercapai(berkas);
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Tahapan berkas">
      {LANGKAH.map((label, n) => (
        <li
          key={label}
          className={cn(
            "border-t-4 pt-1.5 text-xs leading-tight font-medium",
            tercapai[n] ? "border-primary text-foreground" : "border-border text-muted-foreground",
          )}
        >
          {label}
          <span className="sr-only">{tercapai[n] ? " (sudah)" : " (belum)"}</span>
        </li>
      ))}
    </ol>
  );
}
