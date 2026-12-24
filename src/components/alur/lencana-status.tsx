import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { LABEL_STATUS } from "@/lib/alur/status";
import type { KodeStatus } from "@/lib/alur/tipe";

/**
 * Token warna (`--status-<token>` di globals.css) per status. Warna mengikuti
 * tahap, bukan satu warna per status: Tim Administrasi, PPK, PPSPM, Bendahara.
 * Diserahkan ulang, Dikembalikan, dan Selesai punya warna sendiri.
 */
type TokenStatus =
  "diterima" | "diperiksa" | "ppspm" | "bayar" | "ulang" | "dikembalikan" | "selesai";

const TOKEN: Record<KodeStatus, TokenStatus> = {
  diterima: "diterima",
  diperiksa: "diterima",
  ulang: "ulang",
  dikembalikan: "dikembalikan",
  diteruskan_ppk: "diperiksa",
  diperiksa_ppk: "diperiksa",
  diteruskan_ppspm: "ppspm",
  penerbitan_spm: "ppspm",
  diteruskan_bendahara: "bayar",
  proses_pembayaran: "bayar",
  selesai: "selesai",
};

/** Kelas warna per token. Ditulis utuh agar terbaca Tailwind. */
const KELAS: Record<TokenStatus, string> = {
  diterima: "bg-status-diterima-latar text-status-diterima",
  diperiksa: "bg-status-diperiksa-latar text-status-diperiksa",
  ppspm: "bg-status-ppspm-latar text-status-ppspm",
  bayar: "bg-status-bayar-latar text-status-bayar",
  ulang: "bg-status-ulang-latar text-status-ulang",
  dikembalikan: "bg-status-dikembalikan-latar text-status-dikembalikan",
  selesai: "bg-status-selesai-latar text-status-selesai",
};

/** Warna CSS status untuk grafik, mis. "var(--status-ppspm)". */
export function warnaStatus(status: KodeStatus): string {
  return `var(--status-${TOKEN[status]})`;
}

export function LencanaStatus({ status, className }: { status: KodeStatus; className?: string }) {
  return (
    <Badge variant="secondary" className={cn(KELAS[TOKEN[status]], className)}>
      {LABEL_STATUS[status]}
    </Badge>
  );
}
