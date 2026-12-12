"use client";

import { usePathname } from "next/navigation";
import { judulUntuk } from "@/config/navigasi";

/*
 * Bacaan pathname dipisah ke komponen kecil di dalam <Suspense> agar app shell
 * tetap masuk static shell, juga di rute dinamis seperti /berkas/[id]
 * (lihat node_modules/next/dist/docs/messages/blocking-prerender-client-hook.md).
 */

/** Penanda menu aktif. Induk menata dirinya dengan `has-data-active:`. */
export function PenandaAktif({ href }: { href: string }) {
  const pathname = usePathname();
  const aktif = pathname === href || pathname.startsWith(`${href}/`);
  return aktif ? (
    <span data-active className="sr-only">
      (halaman ini)
    </span>
  ) : null;
}

/** Judul halaman di bilah atas. */
export function JudulHalaman() {
  return <>{judulUntuk(usePathname())}</>;
}
