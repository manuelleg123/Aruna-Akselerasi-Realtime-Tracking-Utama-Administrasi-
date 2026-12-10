import { Suspense } from "react";
import { KepalaHalaman } from "@/components/kepala-halaman";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { punyaPeran, wajibLogin } from "@/lib/sesi";

export default function HalamanAdmin() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Memeriksa sesi...</p>}>
      <IsiAdmin />
    </Suspense>
  );
}

async function IsiAdmin() {
  const sesi = await wajibLogin("/admin");
  const bolehMasuk = punyaPeran(sesi, "admin");

  return (
    <>
      <KepalaHalaman sesi={sesi} />
      <main className="mx-auto w-full max-w-3xl p-6">
        {bolehMasuk ? (
          <Card>
            <CardHeader>
              <CardTitle>Panel admin (contoh)</CardTitle>
              <CardDescription>
                Anda melihat halaman ini karena peran Anda admin. Isi panel admin menyusul.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Akses ditolak</CardTitle>
              <CardDescription>
                Halaman ini hanya untuk peran admin. Peran Anda: {sesi.user.role}.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </main>
    </>
  );
}
