"use client";

import { ShieldX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { hrefMenu } from "@/config/navigasi";
import { LABEL_MENU, LABEL_ROLE } from "@/lib/alur/akses";
import type { KunciMenu, Role } from "@/lib/alur/tipe";

/** Kartu "Akses ditolak", bukan error. Dipakai juga oleh penjaga halaman di server. */
export function KartuAksesDitolak({
  menu,
  role,
  pertama,
}: {
  menu: KunciMenu;
  role: Role;
  /** Menu pertama yang boleh dibuka, untuk tombol pindah. */
  pertama?: KunciMenu;
}) {
  return (
    <Card className="mx-auto mt-6 max-w-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldX className="size-5 text-destructive" aria-hidden />
          {pertama ? "Akses ditolak" : "Belum ada akses"}
        </CardTitle>
        <CardDescription>
          {pertama
            ? `Menu ${LABEL_MENU[menu]} tidak dibuka untuk role ${LABEL_ROLE[role]}.`
            : "Role ini belum diberi akses ke menu apa pun. Hubungi admin."}
        </CardDescription>
      </CardHeader>
      {pertama && (
        <CardFooter>
          <Button render={<Link href={hrefMenu(pertama)} />} nativeButton={false}>
            Buka {LABEL_MENU[pertama]}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
