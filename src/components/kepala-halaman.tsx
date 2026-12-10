import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { TombolKeluar } from "@/components/tombol-keluar";
import type { Sesi } from "@/lib/auth";

const MENU = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/uji", label: "Uji" },
  { href: "/admin", label: "Admin" },
];

/** Bilah atas untuk halaman yang sudah login. */
export function KepalaHalaman({ sesi }: { sesi: Sesi }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-6 py-3">
      <nav className="flex items-center gap-4 text-sm">
        <Link href="/" className="font-semibold">
          ARUNA
        </Link>
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} className="text-muted-foreground hover:text-foreground">
            {m.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3 text-sm">
        <span>{sesi.user.name}</span>
        <Badge variant="secondary">{sesi.user.role ?? "tanpa peran"}</Badge>
        <TombolKeluar />
      </div>
    </header>
  );
}
