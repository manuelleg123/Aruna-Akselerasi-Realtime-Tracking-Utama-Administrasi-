import { FlaskConical, LayoutDashboard, type LucideIcon, ShieldCheck } from "lucide-react";
import type { Peran } from "@/lib/peran";

export type ItemMenu = {
  label: string;
  href: string;
  ikon: LucideIcon;
  /** Peran yang boleh melihat menu ini. Kosong = semua pengguna yang login. */
  peran?: readonly Peran[];
};

/**
 * Menu sidebar. Menyembunyikan menu hanya soal tampilan: setiap halaman tetap
 * memeriksa login dan perannya sendiri lewat `src/lib/sesi.ts`.
 */
export const MENU: readonly ItemMenu[] = [
  { label: "Dashboard", href: "/dashboard", ikon: LayoutDashboard },
  { label: "Uji dependency", href: "/uji", ikon: FlaskConical },
  { label: "Admin", href: "/admin", ikon: ShieldCheck, peran: ["admin"] },
];

/** Menu yang boleh dilihat peran tertentu. `null` = peran belum diketahui. */
export function menuUntuk(peran: string | null | undefined): ItemMenu[] {
  return MENU.filter((m) => !m.peran || m.peran.includes(peran as Peran));
}

/** Judul halaman untuk bilah atas, dari menu yang path-nya cocok. */
export function judulUntuk(pathname: string): string {
  const cocok = MENU.find((m) => pathname === m.href || pathname.startsWith(`${m.href}/`));
  return cocok?.label ?? "ARUNA";
}
