import { Suspense } from "react";
import { KerangkaAplikasi } from "@/components/aplikasi/kerangka-aplikasi";
import { PenyediaDataAruna } from "@/components/aplikasi/penyedia-data";
import { ProfilMemuat, ProfilPengguna } from "@/components/aplikasi/profil-pengguna";
import { Toaster } from "@/components/ui/sonner";
import { labelPeran } from "@/lib/peran";
import { ambilSesi } from "@/lib/sesi";

/**
 * Layout semua halaman yang wajib login.
 *
 * Layout ini hanya MENAMPILKAN data sesi. Layout tidak dirender ulang saat
 * berpindah halaman, jadi pengecekan login tetap dilakukan di setiap halaman
 * lewat `wajibLogin` (lihat src/lib/sesi.ts), dan pengecekan hak menu lewat
 * `WajibAkses`. Halaman baru di sini juga perlu ditambahkan ke `matcher`
 * di src/proxy.ts.
 *
 * Tahap tampilan: role untuk tampilan diambil dari pratinjau role (data
 * dummy di PenyediaDataAruna), bukan dari peran Better Auth.
 */
export default function LayoutAplikasi({ children }: LayoutProps<"/">) {
  return (
    <PenyediaDataAruna>
      <KerangkaAplikasi
        profil={
          <Suspense fallback={<ProfilMemuat />}>
            <ProfilSesi />
          </Suspense>
        }
      >
        {children}
      </KerangkaAplikasi>
      {/* Jarak bawah agar toast tidak menutupi footer yang tetap. */}
      <Toaster position="bottom-center" offset={{ bottom: 64 }} mobileOffset={{ bottom: 56 }} />
    </PenyediaDataAruna>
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
