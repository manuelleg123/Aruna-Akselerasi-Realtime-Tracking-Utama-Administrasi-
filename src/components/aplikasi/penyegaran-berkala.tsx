"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { mulaiPenyegaran } from "@/lib/penyegaran";

/**
 * Memuat ulang data halaman dari server tiap 60 detik selama tab terlihat
 * (keputusan desain nomor 13), setelah cek singkat bahwa server terjangkau
 * (`/api/sehat`, batas 5 detik). Bila cek gagal, putaran itu dilewati agar
 * halaman tidak berganti galat saat jaringan putus. `router.refresh()` hanya mengganti data dari
 * server: state di peramban (saringan, halaman tabel, modal yang terbuka)
 * tetap. Dipasang di Dashboard, Daftar Pengajuan Berkas, dan Lacak SPJ.
 */
export function PenyegaranBerkala() {
  const router = useRouter();
  useEffect(() => mulaiPenyegaran(() => router.refresh(), document), [router]);
  return null;
}
