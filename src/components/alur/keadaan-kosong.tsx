import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { cn } from "cn";

/** Pesan saat daftar kosong. */
export function KeadaanKosong({
  pesan,
  ikon: Ikon = Inbox,
  className,
  children,
}: {
  pesan: string;
  ikon?: LucideIcon;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground",
        className,
      )}
    >
      <Ikon className="size-6" aria-hidden />
      <p>{pesan}</p>
      {children}
    </div>
  );
}
