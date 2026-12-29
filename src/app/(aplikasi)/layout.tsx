import { Suspense } from "react";
import { KerangkaAplikasi } from "@/components/aplikasi/kerangka-aplikasi";
import { PenyediaDataAruna } from "@/components/aplikasi/penyedia-data";
import { ProfilMemuat, ProfilPengguna } from "@/components/aplikasi/profil-pengguna";
import { Toaster } from "@/components/ui/sonner";
import { LABEL_ADMIN, LABEL_ROLE } from "@/lib/alur/akses";
import { ambilIdentitasKlien } from "@/lib/data/basis-data";
import { ambilIdentitas } from "@/lib/sesi";

/**
 * Layout semua halaman yang wajib login.
 *
 * Layout ini hanya MENAMPILKAN data identitas. Layout tidak dirender ulang
 * saat berpindah halaman, jadi pengecekan login, status pegawai, kewajiban
 * ganti kata sandi, dan hak menu dilakukan di server oleh setiap halaman
 * lewat `HalamanAplikasi` / `wajibHalaman` (src/lib/sesi.ts). Halaman baru
 * di sini juga perlu ditambahkan ke `matcher` di src/proxy.ts.
 *
 * Identitas akun dikirim ke klien sebagai promise tanpa ditunggu, lalu dibaca
 * di dalam <Suspense> (sidebar, pratinjau, isi halaman), agar shell tetap
 * masuk static shell. Data berkas tiap halaman dibaca dari database oleh
 * halamannya sendiri (src/lib/data/basis-data.ts).
 */
export default function LayoutAplikasi({ children }: LayoutProps<"/">) {
  return (
    <PenyediaDataAruna identitas={ambilIdentitasKlien()}>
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
  const identitas = await ambilIdentitas();
  // Tanpa identitas aktif, halaman sendiri yang mengarahkan.
  if (identitas.status !== "aktif") return <ProfilMemuat />;
  const { pengguna, username } = identitas;
  const labelPeran = [LABEL_ROLE[pengguna.role], pengguna.admin && LABEL_ADMIN]
    .filter(Boolean)
    .join(" · ");
  return <ProfilPengguna nama={pengguna.nama} username={username} labelPeran={labelPeran} />;
}
