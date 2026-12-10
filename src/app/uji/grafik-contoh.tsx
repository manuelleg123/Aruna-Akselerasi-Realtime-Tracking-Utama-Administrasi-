"use client";

import { format, parseISO, startOfWeek } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BarisContoh } from "./tipe";

/** Jumlah kegiatan dummy per minggu (minggu dimulai Senin). */
export function GrafikContoh({ data }: { data: BarisContoh[] }) {
  const perMinggu = useMemo(() => {
    const hitung = new Map<string, number>();
    for (const baris of data) {
      const awal = format(startOfWeek(parseISO(baris.tanggal), { weekStartsOn: 1 }), "yyyy-MM-dd");
      hitung.set(awal, (hitung.get(awal) ?? 0) + 1);
    }
    return [...hitung.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([awal, jumlah]) => ({
        minggu: format(parseISO(awal), "d MMM", { locale: localeId }),
        jumlah,
      }));
  }, [data]);

  if (perMinggu.length === 0) {
    return <p className="text-sm text-muted-foreground">Belum ada data untuk grafik.</p>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={perMinggu} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="minggu" tickLine={false} axisLine={false} fontSize={12} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
          <Tooltip
            formatter={(nilai) => [nilai, "Kegiatan"]}
            labelFormatter={(label) => `Minggu ${label}`}
            cursor={{ fill: "var(--muted)" }}
          />
          <Bar dataKey="jumlah" fill="var(--primary)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
