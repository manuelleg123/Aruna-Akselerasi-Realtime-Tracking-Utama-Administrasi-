"use client";

import Link from "next/link";
import { Suspense } from "react";
import { menuUntuk } from "@/config/navigasi";
import { menuDiizinkan } from "@/lib/alur/akses";
import { useKerangka } from "./kerangka-aplikasi";
import { PenandaAktif } from "./penanda-aktif";
import { useDataAruna } from "./penyedia-data";

/** Menu sidebar, dibentuk dari matriks hak akses untuk pengguna yang sedang dipakai. */
export function DaftarMenu() {
  const { tutupSidebar } = useKerangka();
  const { data, pengguna } = useDataAruna();
  const menu = menuUntuk(menuDiizinkan(pengguna.role, data.hakAkses));

  return (
    <nav className="flex flex-col gap-y-1 p-2">
      {menu.map(({ href, label, ikon: Ikon }) => {
        // "/serah-terima/baru" aktif untuk seluruh "/serah-terima/...".
        const dasar = href.replace(/\/baru$/, "");
        return (
          <Link
            key={href}
            href={href}
            onClick={tutupSidebar}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground has-data-active:bg-sidebar-accent has-data-active:font-medium has-data-active:text-sidebar-accent-foreground"
          >
            <Ikon className="size-4 shrink-0" />
            {label}
            <Suspense fallback={null}>
              <PenandaAktif href={dasar} />
            </Suspense>
          </Link>
        );
      })}
      {menu.length === 0 && (
        <p className="px-2 py-1.5 text-sm text-muted-foreground">
          Belum ada akses. Hubungi admin.
        </p>
      )}
    </nav>
  );
}
