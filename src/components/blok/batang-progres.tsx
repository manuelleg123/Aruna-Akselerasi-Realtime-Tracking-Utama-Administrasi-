import type { LucideIcon } from "lucide-react";
import { formatPersen } from "@/lib/format";

/** Batang progres persentase dengan ikon dan label (pengganti linear progress VisActor). */
export function BatangProgres({
  label,
  rasio,
  warna,
  ikon: Ikon,
}: {
  label: string;
  /** 0 sampai 1. */
  rasio: number;
  /** Warna CSS, sebaiknya token, mis. "var(--chart-3)". */
  warna: string;
  ikon?: LucideIcon;
}) {
  const persen = formatPersen(rasio);
  return (
    <div>
      <div className="mb-2 flex items-center gap-x-2">
        {Ikon && <Ikon className="size-6" style={{ color: warna }} />}
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-xl font-medium">{persen}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(rasio * 100)}
          className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full transition-[width]"
            style={{ width: `${Math.min(Math.max(rasio, 0), 1) * 100}%`, backgroundColor: warna }}
          />
        </div>
        <span className="w-9 text-right text-xs text-muted-foreground">{persen}</span>
      </div>
    </div>
  );
}
