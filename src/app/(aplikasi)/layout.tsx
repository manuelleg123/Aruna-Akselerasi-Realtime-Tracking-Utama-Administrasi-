import { Suspense } from "react";
import { DaftarMenu } from "@/components/aplikasi/daftar-menu";
import { KerangkaAplikasi } from "@/components/aplikasi/kerangka-aplikasi";
import { ProfilMemuat, ProfilPengguna } from "@/components/aplikasi/profil-pengguna";
import { labelPeran } from "@/lib/peran";
import { ambilSesi } from "@/lib/sesi";

/**
 * Layout semua halaman yang wajib login.
 *
 * Layout ini hanya MENAMPILKAN data sesi. Layout tidak dirender ulang saat
 * berpindah halaman, jadi pengecekan login dan peran tetap dilakukan di setiap
 * halaman lewat `wajibLogin` / `punyaPeran` (lihat src/lib/sesi.ts).
 * Halaman baru di sini juga perlu ditambahkan ke `matcher` di src/proxy.ts.
 */
export default function LayoutAplikasi({ children }: LayoutProps<"/">) {
  return (
    <KerangkaAplikasi
      profil={
        <Suspense fallback={<ProfilMemuat />}>
          <ProfilSesi />
        </Suspense>
      }
      menu={
        <Suspense fallback={<DaftarMenu peran={null} />}>
          <MenuSesi />
        </Suspense>
      }
    >
      {children}
    </KerangkaAplikasi>
  );
}

async function ProfilSesi() {
  const sesi = await ambilSesi();
  // Tanpa sesi, halaman sendiri yang mengarahkan ke login.
  if (!sesi) return <ProfilMemuat />;
  return (
    <ProfilPengguna
      nama={sesi.user.name}
      username={sesi.user.username ?? ""}
      labelPeran={labelPeran(sesi.user.role)}
    />
  );
}

async function MenuSesi() {
  const sesi = await ambilSesi();
  return <DaftarMenu peran={sesi?.user.role ?? null} />;
}
