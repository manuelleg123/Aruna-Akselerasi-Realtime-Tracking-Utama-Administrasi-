import { ShieldX } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LatarPublik } from "@/components/latar-publik";
import { TombolKeluar } from "@/components/tombol-keluar";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PESAN_TOLAK } from "@/lib/data/identitas";
import { ambilIdentitas } from "@/lib/sesi";

/**
 * Tujuan pengalihan untuk akun yang masih punya sesi tetapi tidak boleh
 * memakai aplikasi: pegawai nonaktif, atau akun yang tidak terhubung ke
 * pegawai. Hanya bisa keluar dari sini.
 */
export default function HalamanAkunDitolak() {
  return (
    <LatarPublik>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memeriksa akun...</p>}>
        <IsiAkunDitolak />
      </Suspense>
    </LatarPublik>
  );
}

async function IsiAkunDitolak() {
  const identitas = await ambilIdentitas();
  if (identitas.status === "tanpa-sesi") redirect("/login");
  if (identitas.status === "aktif") redirect("/dashboard");

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <ShieldX className="size-5 text-destructive" aria-hidden />
          Akun tidak bisa dipakai
        </CardTitle>
        <CardDescription>{PESAN_TOLAK[identitas.alasan]}</CardDescription>
      </CardHeader>
      <CardFooter>
        <TombolKeluar variant="default" />
      </CardFooter>
    </Card>
  );
}
