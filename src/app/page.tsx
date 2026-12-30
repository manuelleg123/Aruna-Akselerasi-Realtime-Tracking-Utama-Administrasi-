import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { hrefMenu } from "@/config/navigasi";
import { menuDiizinkan } from "@/lib/alur/akses";
import { wajibHalaman } from "@/lib/sesi";

/**
 * Alamat awal tanpa tampilan, hanya mengarahkan. Belum login ke /login (proxy
 * sudah mengalihkan pengunjung tanpa cookie; ini untuk cookie yang tidak sah
 * lagi), akun ditolak dan kata sandi awal lewat `wajibHalaman` seperti halaman
 * lain, selebihnya ke menu pertama yang boleh dibuka: Dashboard, atau Lacak
 * SPJ untuk role yang tidak punya Dashboard.
 */
export default function Beranda() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Membuka ARUNA...</p>}>
      <Arahkan />
    </Suspense>
  );
}

async function Arahkan(): Promise<never> {
  // Tidak ada yang bisa di-prerender: tujuannya selalu bergantung pada sesi.
  await connection();
  const { identitas, hakAkses } = await wajibHalaman("/");
  redirect(hrefMenu(menuDiizinkan(identitas.pengguna, hakAkses)[0]));
}
