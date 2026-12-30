import { ShieldX } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KartuPublik, LatarPublik } from "@/components/latar-publik";
import { TombolKeluar } from "@/components/tombol-keluar";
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
      <KartuPublik>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Memeriksa akun...</p>}>
          <IsiAkunDitolak />
        </Suspense>
      </KartuPublik>
    </LatarPublik>
  );
}

async function IsiAkunDitolak() {
  const identitas = await ambilIdentitas();
  if (identitas.status === "tanpa-sesi") redirect("/login");
  if (identitas.status === "aktif") redirect("/");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-heading text-lg font-medium">
          <ShieldX className="size-5 text-destructive" aria-hidden />
          Akun tidak bisa dipakai
        </h2>
        <p className="text-muted-foreground">{PESAN_TOLAK[identitas.alasan]}</p>
      </div>
      <TombolKeluar variant="default" />
    </div>
  );
}
