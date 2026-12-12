"use client";

import { ShieldX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { hrefMenu } from "@/config/navigasi";
import { LABEL_MENU, LABEL_ROLE, menuDiizinkan } from "@/lib/alur/akses";
import type { KunciMenu } from "@/lib/alur/tipe";
import { useDataAruna } from "./penyedia-data";

/**
 * Menampilkan isi halaman hanya bila role pengguna punya hak membuka `menu`.
 * Tanpa hak: kartu "Akses ditolak", bukan error.
 */
export function WajibAkses({ menu, children }: { menu: KunciMenu; children: React.ReactNode }) {
  const { data, pengguna } = useDataAruna();
  const diizinkan = menuDiizinkan(pengguna.role, data.hakAkses);
  if (diizinkan.includes(menu)) return children;

  const pertama = diizinkan[0];
  return (
    <Card className="mx-auto mt-6 max-w-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldX className="size-5 text-destructive" aria-hidden />
          {pertama ? "Akses ditolak" : "Belum ada akses"}
        </CardTitle>
        <CardDescription>
          {pertama
            ? `Menu ${LABEL_MENU[menu]} tidak dibuka untuk role ${LABEL_ROLE[pengguna.role]}.`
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
