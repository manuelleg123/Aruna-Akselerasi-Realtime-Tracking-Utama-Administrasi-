import type { LucideIcon } from "lucide-react";

/** Judul blok dashboard: ikon berwarna primer diikuti teks (pola template). */
export function JudulBlok({ judul, ikon: Ikon }: { judul: string; ikon?: LucideIcon }) {
  return (
    <h2 className="flex items-center gap-2 text-base">
      {Ikon && <Ikon className="size-4 shrink-0 text-primary" />}
      {judul}
    </h2>
  );
}
