"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatAngka } from "@/lib/format";
import { TooltipGrafik } from "./tooltip-grafik";

export type BagianDonat = {
  label: string;
  nilai: number;
  /** Warna CSS, sebaiknya token, mis. "var(--chart-2)". */
  warna: string;
};

/**
 * Setengah donat (gauge) bergaya template, dengan angka total di tengah dan
 * legenda di bawah.
 */
export function SetengahDonat({ data, judulTotal }: { data: BagianDonat[]; judulTotal: string }) {
  const total = data.reduce((jumlah, d) => jumlah + d.nilai, 0);
  const isi = data.map((d) => ({ name: d.label, value: d.nilai, fill: d.warna }));

  return (
    <div className="flex h-full flex-col justify-center">
      {/*
        Rasio 2:1 dikunci agar radius persen bisa dihitung: Recharts memakai
        setengah sisi terpendek (= setengah tinggi) sebagai 100%, jadi 180% = 0,9 x tinggi.
      */}
      <div className="relative mx-auto aspect-[2/1] w-full max-w-md">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={isi}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="95%"
              startAngle={180}
              endAngle={0}
              innerRadius="158%"
              outerRadius="180%"
              paddingAngle={1}
              cornerRadius={6}
              stroke="none"
            />
            <Tooltip content={TooltipGrafik} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-x-0 bottom-[8%] flex flex-col items-center">
          <span className="text-sm text-muted-foreground">{judulTotal}</span>
          <span className="text-3xl font-medium">{formatAngka(total)}</span>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: d.warna }} />
            {d.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
