import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { PenyegaranBerkala } from "@/components/aplikasi/penyegaran-berkala";
import { ambilDataRegister } from "@/lib/data/basis-data";
import { TampilanRegister } from "./tampilan-register";

export default function HalamanRegister() {
  return (
    <HalamanAplikasi asal="/register" menu="register">
      {(sekarang) => <IsiRegister sekarang={sekarang} />}
    </HalamanAplikasi>
  );
}

/** Semua berkas dari database. Saringan dan penomoran halaman di peramban. */
async function IsiRegister({ sekarang }: { sekarang: string }) {
  return (
    <DataHalamanAruna data={await ambilDataRegister()}>
      <TampilanRegister sekarang={sekarang} />
      <PenyegaranBerkala />
    </DataHalamanAruna>
  );
}
