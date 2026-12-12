"use client";

import type { TooltipContentProps } from "recharts";
import { formatAngka } from "@/lib/format";

/**
 * Isi tooltip Recharts yang memakai token tema (popover, border), sehingga
 * tampil benar di mode terang dan gelap. Pakai: <Tooltip content={TooltipGrafik} />.
 */
export function TooltipGrafik({
  active,
  payload,
  label,
}: Partial<TooltipContentProps>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-32 rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {label !== undefined && label !== "" && <div className="mb-1 font-medium">{label}</div>}
      <ul className="flex flex-col gap-1">
        {payload.map((item) => (
          <li key={String(item.dataKey ?? item.name)} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-sm"
              style={{ backgroundColor: item.payload?.fill ?? item.color }}
            />
            <span className="text-muted-foreground">{item.name}</span>
            <span className="ml-auto pl-3 font-medium tabular-nums">
              {typeof item.value === "number" ? formatAngka(item.value) : item.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
