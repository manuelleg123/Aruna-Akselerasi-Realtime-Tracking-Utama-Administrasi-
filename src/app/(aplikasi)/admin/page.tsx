import { Suspense } from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Wadah } from "@/components/wadah";
import { labelPeran } from "@/lib/peran";
import { punyaPeran, wajibLogin } from "@/lib/sesi";

export default function HalamanAdmin() {
  return (
    <Wadah className="max-w-3xl py-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memeriksa sesi...</p>}>
        <IsiAdmin />
      </Suspense>
    </Wadah>
  );
}

async function IsiAdmin() {
  const sesi = await wajibLogin("/admin");
  const bolehMasuk = punyaPeran(sesi, "admin");

  return bolehMasuk ? (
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
          Halaman ini hanya untuk peran admin. Peran Anda: {labelPeran(sesi.user.role)}.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
