import {
  ClipboardList,
  FileInput,
  LayoutDashboard,
  type LucideIcon,
  MapPinned,
  ShieldCheck,
} from "lucide-react";
import { LABEL_MENU } from "@/lib/alur/akses";
import type { KunciMenu } from "@/lib/alur/tipe";

export type ItemMenu = {
  kunci: KunciMenu;
  label: string;
  href: string;
  ikon: LucideIcon;
};

/**
 * Semua menu sidebar, dalam kelompok dan urutan tampil. Urutan ini tetap, apa
 * pun urutan centang di matriks hak akses. Menu yang tampil untuk seorang
 * pengguna ditentukan oleh `menuDiizinkan` (src/lib/alur/akses.ts).
 * Menyembunyikan menu hanya soal tampilan: setiap halaman tetap memeriksa
 * haknya sendiri.
 */
export const KELOMPOK_MENU: readonly (readonly ItemMenu[])[] = [
  [{ kunci: "dashboard", label: LABEL_MENU.dashboard, href: "/dashboard", ikon: LayoutDashboard }],
  [
    { kunci: "register", label: LABEL_MENU.register, href: "/register", ikon: ClipboardList },
    {
      kunci: "serah-terima",
      label: LABEL_MENU["serah-terima"],
      href: "/serah-terima/baru",
      ikon: FileInput,
    },
    { kunci: "lacak", label: LABEL_MENU.lacak, href: "/lacak", ikon: MapPinned },
  ],
  [{ kunci: "admin", label: LABEL_MENU.admin, href: "/admin/pengguna", ikon: ShieldCheck }],
];

const MENU: readonly ItemMenu[] = KELOMPOK_MENU.flat();

/**
 * Kelompok menu yang tampil, hanya yang berisi. Garis pemisah digambar di
 * antara kelompok, jadi tidak pernah ada garis di ujung atau dua garis berurutan.
 */
export function menuUntuk(diizinkan: readonly KunciMenu[]): ItemMenu[][] {
  return KELOMPOK_MENU.map((kelompok) =>
    kelompok.filter((m) => diizinkan.includes(m.kunci)),
  ).filter((kelompok) => kelompok.length > 0);
}

export function hrefMenu(kunci: KunciMenu): string {
  return MENU.find((m) => m.kunci === kunci)!.href;
}

const JUDUL_LAIN: { awalan: string; judul: string }[] = [
  { awalan: "/berkas", judul: "Detail berkas" },
  { awalan: "/serah-terima", judul: LABEL_MENU["serah-terima"] },
  { awalan: "/admin", judul: LABEL_MENU.admin },
  // Tidak ada di sidebar; dihapus bersama tabel Contoh di issue backend.
  { awalan: "/uji", judul: "Uji dependency" },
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
