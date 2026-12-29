"use client";

import { CircleCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { pesanLogin } from "@/lib/pesan-login";

/**
 * Pemberitahuan berhasil di atas form login, mis. setelah ganti kata sandi
 * (`/login?pesan=sandi-diganti`). Teksnya dari kode; nilai `pesan` lain diabaikan.
 */
export function PemberitahuanLogin() {
  const pesan = pesanLogin(useSearchParams().get("pesan"));
  if (!pesan) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-foreground"
    >
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      <p>{pesan}</p>
    </div>
  );
}
