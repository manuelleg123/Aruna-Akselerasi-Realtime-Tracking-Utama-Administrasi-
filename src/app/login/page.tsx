import { redirect } from "next/navigation";
import { Suspense } from "react";
import { KartuPublik, LatarPublik } from "@/components/latar-publik";
import { ambilIdentitas } from "@/lib/sesi";
import { FormLogin } from "./form-login";
import { PemberitahuanLogin } from "./pemberitahuan-login";

export default function HalamanLogin({ searchParams }: PageProps<"/login">) {
  return (
    <LatarPublik>
      <KartuPublik>
        {/* useSearchParams dan sesi dibaca saat request, jadi perlu Suspense. */}
        <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat form...</p>}>
          <SudahMasuk searchParams={searchParams} />
          <PemberitahuanLogin />
          <FormLogin />
        </Suspense>
      </KartuPublik>
    </LatarPublik>
  );
}

/**
 * Pengguna yang sesinya masih sah tidak perlu login lagi: diarahkan ke alamat
 * awal. Diperiksa di server, bukan dari cookie di proxy, karena cookie yang
 * sudah tidak sah akan membuat pengalihan berputar (/ ke /login ke /). Kecuali
 * bila membawa `pesan` (mis. "Kata sandi berhasil diganti"), agar pesannya terbaca.
 */
async function SudahMasuk({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { pesan } = await searchParams;
  if (pesan) return null;
  if ((await ambilIdentitas()).status === "aktif") redirect("/");
  return null;
}
