import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LatarPublik } from "@/components/latar-publik";
import { TombolKeluar } from "@/components/tombol-keluar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ambilIdentitas } from "@/lib/sesi";
import { tujuanAman } from "@/lib/tujuan-aman";
import { FormGantiSandi } from "./form-ganti-sandi";

/**
 * Ganti kata sandi. Pegawai dengan `wajib_ganti_sandi` diarahkan ke sini dari
 * setiap halaman aplikasi sampai kata sandinya diganti. Di luar app shell agar
 * tetap bisa dibuka (bersama tombol keluar) sebelum menu apa pun boleh dibuka.
 */
export default function HalamanGantiSandi({ searchParams }: PageProps<"/ganti-sandi">) {
  return (
    <LatarPublik>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memeriksa akun...</p>}>
        <IsiGantiSandi searchParams={searchParams} />
      </Suspense>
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
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">Ganti kata sandi</CardTitle>
        <CardDescription>
          {identitas.wajibGantiSandi
            ? "Anda masih memakai kata sandi awal. Ganti dulu sebelum memakai ARUNA."
            : `Masuk sebagai @${identitas.username}.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormGantiSandi tujuan={tujuan} />
      </CardContent>
      {identitas.wajibGantiSandi && (
        <CardFooter>
          <TombolKeluar />
        </CardFooter>
      )}
    </Card>
  );
}
