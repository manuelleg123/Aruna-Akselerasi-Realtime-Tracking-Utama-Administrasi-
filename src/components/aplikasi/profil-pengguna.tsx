"use client";

import { ChevronDown, KeyRound, LogOut } from "lucide-react";
import { useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { DialogGantiSandi } from "@/components/aplikasi/dialog-ganti-sandi";
import { keluarDanMuatUlang, PESAN_GAGAL_KELUAR } from "@/lib/keluar";

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  return (kata.length > 1 ? kata[0][0] + kata[1][0] : (kata[0] ?? "?").slice(0, 2)).toUpperCase();
}

/**
 * Profil di kanan atas bilah atas, dengan menu berisi ganti kata sandi (modal) dan keluar.
 * Di layar ponsel hanya avatar; nama dan role tampil di dalam menunya.
 */
export function ProfilPengguna({
  nama,
  username,
  labelPeran,
}: {
  nama: string;
  username: string;
  labelPeran: string;
}) {
  const pemicu = useRef<HTMLButtonElement>(null);
  const [gantiSandi, setGantiSandi] = useState<{ tujuan: string } | null>(null);
  // Tetap `true` sampai halaman berpindah; kembali `false` bila logout gagal.
  const [sedangKeluar, setSedangKeluar] = useState(false);

  // Muat ulang penuh ke /login, jadi tampilan pengguna ini tidak tersisa di
  // peramban (penting di komputer yang dipakai bersama). Bila gagal, tetap di
  // halaman ini dengan toast (Toaster ada di layout aplikasi).
  const keluar = async () => {
    setSedangKeluar(true);
    if (!(await keluarDanMuatUlang())) {
      toast.error(PESAN_GAGAL_KELUAR);
      setSedangKeluar(false);
    }
  };

  // Modal di luar DropdownMenuContent: bila di dalam, ikut hilang saat menunya
  // tertutup. Halaman yang sedang dibuka dicatat saat modal dibuka.
  const bukaGantiSandi = () =>
    setGantiSandi({ tujuan: window.location.pathname + window.location.search });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={pemicu}
          aria-label={`Profil ${nama}`}
          className="flex items-center gap-2 rounded-lg p-1 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-accent sm:pr-2"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
              {inisial(nama)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-40 min-w-0 flex-col sm:flex">
            <span className="truncate text-sm font-medium">{nama}</span>
            <span className="truncate text-xs text-muted-foreground">{labelPeran}</span>
          </span>
          <ChevronDown className="hidden size-4 shrink-0 sm:block" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="truncate font-medium text-foreground sm:hidden">{nama}</span>
              <span className="truncate sm:hidden">{labelPeran}</span>
              <span className="truncate">Masuk sebagai @{username}</span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={bukaGantiSandi}>
            <KeyRound />
            Ganti kata sandi
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" disabled={sedangKeluar} onClick={keluar}>
            <LogOut />
            {sedangKeluar ? "Keluar..." : "Keluar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogGantiSandi
        open={gantiSandi !== null}
        onOpenChange={(buka) => !buka && setGantiSandi(null)}
        tujuan={gantiSandi?.tujuan ?? "/"}
        finalFocus={pemicu}
      />
    </>
  );
}

/** Pengganti profil selama sesi dibaca, dengan ukuran yang sama agar tidak bergeser. */
export function ProfilMemuat() {
  return (
    <div className="flex items-center gap-2 p-1 sm:pr-2" aria-label="Memuat profil">
      <div className="size-9 animate-pulse rounded-full bg-muted" />
      <div className="hidden w-24 flex-col gap-1.5 sm:flex">
        <div className="h-3 w-24 animate-pulse rounded bg-muted" />
        <div className="h-2.5 w-14 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
