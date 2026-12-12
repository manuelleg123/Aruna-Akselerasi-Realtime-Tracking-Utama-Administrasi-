import { Suspense } from "react";
import { Wadah } from "@/components/wadah";
import type { KunciMenu } from "@/lib/alur/tipe";
import { wajibLogin } from "@/lib/sesi";
import { WajibAkses } from "./wajib-akses";

type Props = {
  /** Path halaman, untuk kembali setelah login. */
  asal: string | Promise<string>;
  /** Menu yang harus boleh dibuka role pengguna. */
  menu: KunciMenu;
  /** Isi halaman. `sekarang` = waktu permintaan (ISO), sama di server dan peramban. */
  children: (sekarang: string) => React.ReactNode;
};

/**
 * Kerangka halaman wajib login: cek sesi Better Auth di server, lalu cek hak
 * menu untuk role yang sedang dipakai.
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
  await wajibLogin(await asal);
  const sekarang = new Date().toISOString();
  return <WajibAkses menu={menu}>{children(sekarang)}</WajibAkses>;
}
