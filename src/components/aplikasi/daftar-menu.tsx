"use client";

import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Separator } from "@/components/ui/separator";
import { menuUntuk } from "@/config/navigasi";
import { menuDiizinkan } from "@/lib/alur/akses";
import { useKerangka } from "./kerangka-aplikasi";
import { PenandaAktif } from "./penanda-aktif";
import { usePenggunaTampilan } from "./penyedia-data";

/**
 * Menu sidebar, dibentuk dari hak akses akun yang login (atau pengguna dummy
 * saat pratinjau di mode pengembangan). Garis pemisah hanya di antara
 * kelompok yang berisi. Membaca identitas, jadi dirender di dalam <Suspense>.
 */
export function DaftarMenu() {
  const { tutupSidebar } = useKerangka();
  const tampilan = usePenggunaTampilan();
  const kelompok = tampilan
    ? menuUntuk(menuDiizinkan(tampilan.pengguna, tampilan.hakAksesMenu))
    : [];

  return (
    <nav className="flex flex-col gap-y-1 p-2">
      {kelompok.map((menu, i) => (
        <Fragment key={menu[0].kunci}>
          {i > 0 && <Separator className="my-1 bg-sidebar-border" />}
          {menu.map(({ href, label, ikon: Ikon }) => {
            // "/serah-terima/baru" aktif untuk seluruh "/serah-terima/...".
            const dasar = href.replace(/\/baru$/, "");
            return (
              <Link
                key={href}
                href={href}
                onClick={tutupSidebar}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground has-data-active:bg-sidebar-accent has-data-active:font-medium has-data-active:text-sidebar-accent-foreground"
              >
                <Ikon className="size-4 shrink-0" />
                {label}
                <Suspense fallback={null}>
                  <PenandaAktif href={dasar} />
                </Suspense>
              </Link>
            );
          })}
        </Fragment>
      ))}
      {/* Tanpa identitas (sedang dialihkan), menu dibiarkan kosong. */}
      {tampilan && kelompok.length === 0 && (
        <p className="px-2 py-1.5 text-sm text-muted-foreground">
          Belum ada akses. Hubungi admin.
        </p>
      )}
    </nav>
  );
}
