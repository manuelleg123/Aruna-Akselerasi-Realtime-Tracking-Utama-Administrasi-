import { Suspense } from "react";
import { KepalaHalaman } from "@/components/kepala-halaman";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { wajibLogin } from "@/lib/sesi";

export default function HalamanDashboard() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Memeriksa sesi...</p>}>
      <IsiDashboard />
    </Suspense>
  );
}

async function IsiDashboard() {
  const sesi = await wajibLogin("/dashboard");

  return (
    <>
      <KepalaHalaman sesi={sesi} />
      <main className="mx-auto w-full max-w-3xl p-6">
        <Card>
          <CardHeader>
            <CardTitle>Halo, {sesi.user.name}</CardTitle>
            <CardDescription>
              Halaman ini terlindungi. Pengguna yang belum login diarahkan ke halaman login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted-foreground">Username</dt>
              <dd>{sesi.user.username}</dd>
              <dt className="text-muted-foreground">Peran</dt>
              <dd>{sesi.user.role}</dd>
              <dt className="text-muted-foreground">Sesi berakhir</dt>
              <dd>
                {sesi.session.expiresAt.toLocaleString("id-ID", { timeZone: "Asia/Jayapura" })} WIT
              </dd>
            </dl>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
