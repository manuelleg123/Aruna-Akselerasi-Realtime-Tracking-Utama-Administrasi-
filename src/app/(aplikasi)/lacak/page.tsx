import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { PenyegaranBerkala } from "@/components/aplikasi/penyegaran-berkala";
import { ambilDataLacak } from "@/lib/data/basis-data";
import { TampilanLacak } from "./tampilan-lacak";

export default function HalamanLacak() {
  return (
    <HalamanAplikasi asal="/lacak" menu="lacak">
      {() => <IsiLacak />}
    </HalamanAplikasi>
  );
}

/** Berkas dibatasi di server menurut akun login (pelaksana: miliknya, PJ: timnya). */
async function IsiLacak() {
  return (
    <DataHalamanAruna data={await ambilDataLacak()}>
      <TampilanLacak />
      <PenyegaranBerkala />
    </DataHalamanAruna>
  );
}
