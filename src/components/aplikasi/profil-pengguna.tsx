"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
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
import { authClient } from "@/lib/auth-client";

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  return (kata.length > 1 ? kata[0][0] + kata[1][0] : (kata[0] ?? "?").slice(0, 2)).toUpperCase();
}

/** Profil di atas sidebar, dengan menu berisi tombol keluar. */
export function ProfilPengguna({
  nama,
  username,
  labelPeran,
}: {
  nama: string;
  username: string;
  labelPeran: string;
}) {
  const router = useRouter();
  const [sedangKeluar, mulai] = useTransition();

  const keluar = () =>
    mulai(async () => {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-popup-open:bg-sidebar-accent">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
              {inisial(nama)}
            </AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium text-sidebar-accent-foreground">
              {nama}
            </span>
            <span className="truncate text-xs text-muted-foreground">{labelPeran}</span>
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Masuk sebagai @{username}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={sedangKeluar} onClick={keluar}>
          <LogOut />
          {sedangKeluar ? "Keluar..." : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Pengganti profil selama sesi dibaca, dengan tinggi yang sama agar tidak bergeser. */
export function ProfilMemuat() {
  return (
    <div className="flex w-full items-center gap-2 px-2 py-1" aria-label="Memuat profil">
      <div className="size-9 animate-pulse rounded-full bg-sidebar-accent" />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="h-3 w-24 animate-pulse rounded bg-sidebar-accent" />
        <div className="h-2.5 w-14 animate-pulse rounded bg-sidebar-accent" />
      </div>
    </div>
  );
}
