"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { cn } from "cn";
import { TombolTema } from "@/components/tombol-tema";
import { Button } from "@/components/ui/button";
import { Wadah } from "@/components/wadah";
import { judulUntuk } from "@/config/navigasi";
import { IdentitasAplikasi } from "./identitas-aplikasi";

const KonteksKerangka = createContext<{ tutupSidebar: () => void }>({
  tutupSidebar: () => {},
});

/** Dipakai isi sidebar (mis. tautan menu) untuk menutup sidebar di layar kecil. */
export function useKerangka() {
  return useContext(KonteksKerangka);
}

/**
 * App shell untuk halaman yang wajib login: sidebar kiri dan bilah atas.
 * Bagian yang membaca sesi (profil dan menu) dikirim dari layout server
 * sebagai slot, masing-masing di dalam <Suspense>.
 */
export function KerangkaAplikasi({
  profil,
  menu,
  children,
}: {
  profil: React.ReactNode;
  menu: React.ReactNode;
  children: React.ReactNode;
}) {
  const [terbuka, setTerbuka] = useState(false);
  const tutupSidebar = () => setTerbuka(false);

  return (
    <KonteksKerangka value={{ tutupSidebar }}>
      <div className="flex min-h-dvh">
        {/* Latar gelap di belakang sidebar saat terbuka di layar kecil. */}
        <div
          aria-hidden
          onClick={tutupSidebar}
          className={cn(
            "fixed inset-0 z-30 bg-black/40 transition-opacity md:hidden",
            terbuka ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
        <aside
          id="sidebar"
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex h-dvh w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
            "transition-transform duration-300 ease-in-out md:sticky md:top-0 md:translate-x-0",
            terbuka ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-2">
            {profil}
          </div>
          <div className="flex-1 overflow-y-auto">{menu}</div>
          <IdentitasAplikasi />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <BilahAtas terbuka={terbuka} onToggle={() => setTerbuka((t) => !t)} />
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </KonteksKerangka>
  );
}

function BilahAtas({ terbuka, onToggle }: { terbuka: boolean; onToggle: () => void }) {
  const pathname = usePathname();

  return (
    <header className="border-b border-border">
      <Wadah className="flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onToggle}
            aria-controls="sidebar"
            aria-expanded={terbuka}
          >
            {terbuka ? <X /> : <Menu />}
            <span className="sr-only">{terbuka ? "Tutup menu" : "Buka menu"}</span>
          </Button>
          <h1 className="truncate text-2xl font-medium">{judulUntuk(pathname)}</h1>
        </div>
        <TombolTema />
      </Wadah>
    </header>
  );
}
