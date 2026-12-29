import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { PenyegaranBerkala } from "@/components/aplikasi/penyegaran-berkala";
import { ambilDataDashboardDb, ambilKalender } from "@/lib/data/basis-data";
import { TampilanDashboard } from "./tampilan-dashboard";

export default function HalamanDashboard() {
  return (
    <HalamanAplikasi asal="/dashboard" menu="dashboard">
      {(sekarang) => <IsiDashboard sekarang={sekarang} />}
    </HalamanAplikasi>
  );
}

/** Ringkasan dihitung di server; daftar berkas tidak dikirim ke peramban. */
async function IsiDashboard({ sekarang }: { sekarang: string }) {
  const [hasil, kalender] = await Promise.all([ambilDataDashboardDb(sekarang), ambilKalender()]);
  return (
    <DataHalamanAruna data={{}}>
      <TampilanDashboard sekarang={sekarang} {...hasil} batasPemasukan={kalender.batas.pemasukan} />
      <PenyegaranBerkala />
    </DataHalamanAruna>
  );
}
