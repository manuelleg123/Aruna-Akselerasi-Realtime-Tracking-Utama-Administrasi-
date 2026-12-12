"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TooltipGrafik } from "./tooltip-grafik";

export type SeriBatang = {
  kunci: string;
  label: string;
  /** Warna CSS, sebaiknya token, mis. "var(--chart-1)". */
  warna: string;
};

/**
 * Grafik batang bergaya template: batang membulat penuh, beberapa seri
 * berdampingan, tanpa legenda bawaan (legenda dibuat dengan MetrikLegenda).
 * Label sumbu X sudah diformat di server dan dikirim di `data`.
 */
export function GrafikBatang({
  data,
  kunciX,
  seri,
}: {
  data: Record<string, string | number>[];
  kunciX: string;
  seri: SeriBatang[];
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Tidak ada data pada periode ini.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 0, bottom: 0, left: -20 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey={kunciX}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tick={{ fill: "var(--muted-foreground)" }}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tick={{ fill: "var(--muted-foreground)" }}
        />
        <Tooltip content={TooltipGrafik} cursor={{ fill: "var(--muted)", radius: 8 }} />
        {seri.map((s) => (
          <Bar
            key={s.kunci}
            dataKey={s.kunci}
            name={s.label}
            fill={s.warna}
            radius={12}
            maxBarSize={28}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
