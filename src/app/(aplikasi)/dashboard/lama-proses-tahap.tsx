import { Hourglass } from "lucide-react";
import { JudulBlok } from "@/components/blok/judul-blok";
import { Card } from "@/components/ui/card";
import type { LamaTahap } from "@/lib/alur/tahap";

const satuDesimal = (n: number) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Blok "Lama proses per tahap": rata-rata hari kerja setiap tahap dibanding
 * batasnya. Untuk pemantauan Kepala BPS dan Kasubbag Umum. Sengaja dibuat
 * terpisah (komponen dan `lamaProsesPerTahap`) karena masih akan dievaluasi.
 */
export function LamaProsesTahap({ data }: { data: LamaTahap[] }) {
  // Skala batang: nilai terbesar di antara rata-rata dan batas, agar penanda batas selalu terlihat.
  const maks = Math.max(1, ...data.map((d) => Math.max(d.rata ?? 0, d.batas)));
  return (
    <Card className="gap-4 px-4">
      <JudulBlok judul="Lama proses per tahap" ikon={Hourglass} />
      <ul aria-label="Rata-rata lama proses per tahap" className="flex flex-col gap-3">
        {data.map((d) => {
          const lewat = d.rata !== null && d.rata > d.batas;
          return (
            <li
              key={d.tahap}
              className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-[12rem_minmax(0,1fr)_18rem] sm:items-center sm:gap-4"
            >
              <span className="font-medium">{d.label}</span>
              <span className="relative h-3 rounded-full bg-muted" aria-hidden>
                {d.rata !== null && (
                  <span
                    className={`block h-full rounded-full ${lewat ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${(d.rata / maks) * 100}%` }}
                  />
                )}
                <span
                  className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground/60"
                  style={{ left: `calc(${(d.batas / maks) * 100}% - 1px)` }}
                />
              </span>
              <span className="flex flex-wrap items-baseline gap-x-2 sm:justify-end">
                {d.rata === null ? (
                  <span className="text-muted-foreground">Belum ada data</span>
                ) : (
                  <span className={lewat ? "font-medium text-destructive" : "font-medium"}>
                    {satuDesimal(d.rata)} hari kerja
                    {lewat && " · melebihi batas"}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">batas {d.batas} HK</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Rata-rata setiap kunjungan berkas ke tahap itu yang sudah selesai, dari masuk sampai
        diteruskan, dikembalikan, diserahkan ulang, atau selesai. Berkas yang dua kali masuk ke
        tahap yang sama dihitung dua kali. Garis tegak menandai batas. Berkas yang masih berada di
        tahapnya dipantau di &ldquo;Perlu perhatian&rdquo;.
      </p>
    </Card>
  );
}
