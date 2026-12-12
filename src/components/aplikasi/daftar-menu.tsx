"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { menuUntuk } from "@/config/navigasi";
import { useKerangka } from "./kerangka-aplikasi";

/**
 * Menu sidebar. Sebelum sesi terbaca (`peran` null), hanya menu tanpa syarat
 * peran yang tampil; menu khusus peran muncul setelah sesi terbaca.
 */
export function DaftarMenu({ peran }: { peran: string | null }) {
  const pathname = usePathname();
  const { tutupSidebar } = useKerangka();

  return (
    <nav className="flex flex-col gap-y-1 p-2">
      {menuUntuk(peran).map(({ href, label, ikon: Ikon }) => {
        const aktif = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={tutupSidebar}
            aria-current={aktif ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              aktif && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
            )}
          >
            <Ikon className="size-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
