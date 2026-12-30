import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KartuPublik, LatarPublik } from "@/components/latar-publik";
import { TombolKeluar } from "@/components/tombol-keluar";
import { buttonVariants } from "@/components/ui/button";
import { ambilIdentitas } from "@/lib/sesi";
import { tujuanAman } from "@/lib/tujuan-aman";
import { FormGantiSandi } from "./form-ganti-sandi";

/**
 * Ganti kata sandi. Pegawai dengan `wajib_ganti_sandi` diarahkan ke sini dari
 * setiap halaman aplikasi sampai kata sandinya diganti. Di luar app shell agar
 * tetap bisa dibuka (bersama tombol keluar) sebelum menu apa pun boleh dibuka.
 * Pengguna lain biasanya mengganti lewat modal di menu profil; bila halaman ini
 * dibuka langsung, ada tombol kembali ke halaman utama.
 */
export default function HalamanGantiSandi({ searchParams }: PageProps<"/ganti-sandi">) {
  return (
    <LatarPublik>
      <KartuPublik>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Memeriksa akun...</p>}>
          <IsiGantiSandi searchParams={searchParams} />
        </Suspense>
      </KartuPublik>
    </LatarPublik>
  );
}

async function IsiGantiSandi({ searchParams }: Pick<PageProps<"/ganti-sandi">, "searchParams">) {
  const { callbackURL } = await searchParams;
  const tujuan = tujuanAman(typeof callbackURL === "string" ? callbackURL : null);
  const identitas = await ambilIdentitas();
  if (identitas.status === "tanpa-sesi") {
    redirect(`/login?callbackURL=${encodeURIComponent("/ganti-sandi")}`);
  }
  if (identitas.status === "ditolak") redirect("/akun-ditolak");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-medium">Ganti kata sandi</h2>
        <p className="text-muted-foreground">
          {identitas.wajibGantiSandi
            ? "Anda masih memakai kata sandi awal. Ganti dulu sebelum memakai ARUNA."
            : `Masuk sebagai @${identitas.username}. Setelah disimpan, Anda akan diminta masuk lagi dengan kata sandi baru.`}
        </p>
      </div>
      <FormGantiSandi tujuan={tujuan} />
      {identitas.wajibGantiSandi ? (
        <TombolKeluar />
      ) : (
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft aria-hidden />
          Kembali ke halaman utama
        </Link>
      )}
    </div>
  );
}
