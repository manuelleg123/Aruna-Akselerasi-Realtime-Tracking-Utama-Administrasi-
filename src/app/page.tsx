import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const TAUTAN = [
  { href: "/login", label: "Login", keterangan: "Masuk dengan username dan kata sandi." },
  { href: "/dashboard", label: "Dashboard", keterangan: "Halaman terlindungi, wajib login." },
  { href: "/admin", label: "Admin", keterangan: "Contoh halaman khusus peran admin." },
  { href: "/uji", label: "Halaman uji", keterangan: "Bukti setiap dependency bekerja." },
];

export default function Beranda() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">ARUNA</CardTitle>
          <CardDescription>
            Akselerasi Realtime dan Tracking Utama Administrasi, BPS Kabupaten
            Sorong Selatan. Tahap fondasi: uji konfigurasi dependency.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3">
            {TAUTAN.map((t) => (
              <li key={t.href} className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">{t.keterangan}</span>
                <Link href={t.href} className={buttonVariants({ variant: "outline" })}>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
