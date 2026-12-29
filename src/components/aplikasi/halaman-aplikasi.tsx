import { Suspense } from "react";
import { Wadah } from "@/components/wadah";
import { menuDiizinkan } from "@/lib/alur/akses";
import type { KunciMenu } from "@/lib/alur/tipe";
import { wajibHalaman } from "@/lib/sesi";
import { KartuAksesDitolak, WajibAkses } from "./wajib-akses";

type Props = {
  /** Path halaman, untuk kembali setelah login atau ganti kata sandi. */
  asal: string | Promise<string>;
  /** Menu yang harus boleh dibuka akun yang login. */
  menu: KunciMenu;
  /** Isi halaman. `sekarang` = waktu permintaan (ISO), sama di server dan peramban. */
  children: (sekarang: string) => React.ReactNode;
};

/**
 * Kerangka halaman wajib login. Di server: cek sesi, pegawai aktif, kewajiban
 * ganti kata sandi, lalu hak menu dari tabel hak akses. Tanpa hak, isi
 * halaman tidak dirender sama sekali, termasuk saat URL diketik langsung.
 */
export function HalamanAplikasi(props: Props) {
  return (
    <Suspense
      fallback={<Wadah className="py-6 text-sm text-muted-foreground">Memuat halaman...</Wadah>}
    >
      <IsiHalaman {...props} />
    </Suspense>
  );
}

async function IsiHalaman({ asal, menu, children }: Props) {
  const { identitas, hakAkses, diizinkan } = await wajibHalaman(await asal, menu);
  if (!diizinkan) {
    const { pengguna } = identitas;
    return (
      <Wadah>
        <KartuAksesDitolak
          menu={menu}
          role={pengguna.role}
          pertama={menuDiizinkan(pengguna, hakAkses)[0]}
        />
      </Wadah>
    );
  }
  const sekarang = new Date().toISOString();
  return <WajibAkses menu={menu}>{children(sekarang)}</WajibAkses>;
}
