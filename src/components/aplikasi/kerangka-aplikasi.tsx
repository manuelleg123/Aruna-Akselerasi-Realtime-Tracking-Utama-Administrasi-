"use client";

import { Menu, X } from "lucide-react";
import { createContext, Suspense, useContext, useState } from "react";
import { cn } from "cn";
import { TombolTema } from "@/components/tombol-tema";
import { Button } from "@/components/ui/button";
import { Wadah } from "@/components/wadah";
import { DaftarMenu } from "./daftar-menu";
import { FooterAplikasi } from "./footer-aplikasi";
import { LogoAruna } from "./logo-aruna";
import { PemilihPratinjau } from "./pemilih-pratinjau";
import { JudulHalaman } from "./penanda-aktif";
import { PoweredByVisActor } from "./powered-by-visactor";

const KonteksKerangka = createContext<{ tutupSidebar: () => void }>({
  tutupSidebar: () => {},
});

/** Dipakai isi sidebar (mis. tautan menu) untuk menutup sidebar di layar kecil. */
export function useKerangka() {
  return useContext(KonteksKerangka);
}

/**
 * App shell untuk halaman yang wajib login: sidebar kiri (logo, menu, blok
 * VisActor), bilah atas (judul, pratinjau role, tema, profil), dan footer.
 * Profil (membaca sesi) dikirim dari layout server sebagai slot di dalam
 * <Suspense>. Menu dibentuk dari hak akses akun yang login, yang dibaca di
 * dalam <Suspense> agar shell tetap masuk static shell.
 *
 * Bilah atas (`sticky top-0`) dan footer (`sticky bottom-0`) tetap terlihat;
 * hanya isi halaman yang bergulir. Lapisannya z-20, di bawah latar gelap
 * sidebar ponsel (z-30).
 */
export function KerangkaAplikasi({
  profil,
  children,
}: {
  profil: React.ReactNode;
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
          <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-4">
            <LogoAruna onClick={tutupSidebar} />
          </div>
          <div className="flex-1 overflow-y-auto">
            {/* Menu mengikuti identitas akun, yang dibaca saat request. */}
            <Suspense fallback={null}>
              <DaftarMenu />
            </Suspense>
          </div>
          <PoweredByVisActor />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <BilahAtas
            terbuka={terbuka}
            onToggle={() => setTerbuka((t) => !t)}
            profil={profil}
          />
          <main className="flex-1">{children}</main>
          <FooterAplikasi />
        </div>
      </div>
    </KonteksKerangka>
  );
}

function BilahAtas({
  terbuka,
  onToggle,
  profil,
}: {
  terbuka: boolean;
  onToggle: () => void;
  profil: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background">
      <Wadah className="flex h-16 items-center justify-between gap-2 sm:gap-4">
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
          <h1 className="truncate text-lg font-medium sm:text-2xl">
            <Suspense fallback={null}>
              <JudulHalaman />
            </Suspense>
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Suspense fallback={null}>
            <PemilihPratinjau />
          </Suspense>
          <TombolTema />
          {profil}
        </div>
      </Wadah>
    </header>
  );
}
