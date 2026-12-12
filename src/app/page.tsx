import Link from "next/link";
import { LatarPublik } from "@/components/latar-publik";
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
    <LatarPublik>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-xl">Selamat datang</CardTitle>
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
    </LatarPublik>
  );
}
