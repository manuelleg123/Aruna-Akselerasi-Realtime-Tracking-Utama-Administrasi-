import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { LABEL_STATUS } from "@/lib/alur/status";
import type { KodeStatus } from "@/lib/alur/tipe";

/** Kelas warna per status. Ditulis utuh agar terbaca Tailwind. */
const WARNA: Record<KodeStatus, string> = {
  diterima: "bg-status-diterima-latar text-status-diterima",
  diperiksa: "bg-status-diperiksa-latar text-status-diperiksa",
  dikembalikan: "bg-status-dikembalikan-latar text-status-dikembalikan",
  ulang: "bg-status-ulang-latar text-status-ulang",
  lengkap: "bg-status-lengkap-latar text-status-lengkap",
  bayar: "bg-status-bayar-latar text-status-bayar",
  selesai: "bg-status-selesai-latar text-status-selesai",
};

/** Warna CSS status untuk grafik, mis. "var(--status-lengkap)". */
export function warnaStatus(status: KodeStatus): string {
  return `var(--status-${status})`;
}

export function LencanaStatus({ status, className }: { status: KodeStatus; className?: string }) {
  return (
    <Badge variant="secondary" className={cn(WARNA[status], className)}>
      {LABEL_STATUS[status]}
    </Badge>
  );
}
