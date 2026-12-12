import {
  ClipboardList,
  FileInput,
  FlaskConical,
  LayoutDashboard,
  type LucideIcon,
  MapPinned,
  UsersRound,
} from "lucide-react";
import { LABEL_MENU } from "@/lib/alur/akses";
import type { KunciMenu } from "@/lib/alur/tipe";

export type ItemMenu = {
  kunci: KunciMenu | "uji";
  label: string;
  href: string;
  ikon: LucideIcon;
};

/**
 * Semua menu sidebar. Menu yang tampil untuk seorang pengguna ditentukan oleh
 * matriks hak akses (`menuDiizinkan` di src/lib/alur/akses.ts). Menyembunyikan
 * menu hanya soal tampilan: setiap halaman tetap memeriksa haknya sendiri.
 */
export const MENU: readonly ItemMenu[] = [
  { kunci: "admin", label: LABEL_MENU.admin, href: "/admin/pengguna", ikon: UsersRound },
  { kunci: "dashboard", label: LABEL_MENU.dashboard, href: "/dashboard", ikon: LayoutDashboard },
  { kunci: "register", label: LABEL_MENU.register, href: "/register", ikon: ClipboardList },
  {
    kunci: "serah-terima",
    label: LABEL_MENU["serah-terima"],
    href: "/serah-terima/baru",
    ikon: FileInput,
  },
  { kunci: "lacak", label: LABEL_MENU.lacak, href: "/lacak", ikon: MapPinned },
  // Halaman uji dependency, dihapus bersama tabel Contoh di issue backend.
  { kunci: "uji", label: "Uji dependency", href: "/uji", ikon: FlaskConical },
];

/** Menu yang tampil, urut sesuai `diizinkan`. Uji dependency hanya untuk Administrator. */
export function menuUntuk(diizinkan: readonly KunciMenu[]): ItemMenu[] {
  const daftar = diizinkan.flatMap((k) => MENU.filter((m) => m.kunci === k));
  return diizinkan.includes("admin") ? [...daftar, MENU.find((m) => m.kunci === "uji")!] : daftar;
}

export function hrefMenu(kunci: KunciMenu): string {
  return MENU.find((m) => m.kunci === kunci)!.href;
}

const JUDUL_LAIN: { awalan: string; judul: string }[] = [
  { awalan: "/berkas", judul: "Detail berkas" },
  { awalan: "/serah-terima", judul: LABEL_MENU["serah-terima"] },
  { awalan: "/admin", judul: LABEL_MENU.admin },
];

/** Judul halaman untuk bilah atas, dari menu yang path-nya cocok. */
export function judulUntuk(pathname: string): string {
  const cocok = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    MENU.find((m) => cocok(m.href))?.label ??
    JUDUL_LAIN.find((j) => cocok(j.awalan))?.judul ??
    "ARUNA"
  );
}
