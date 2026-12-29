import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { ambilDataDetail } from "@/lib/data/basis-data";
import { TampilanDetail } from "./tampilan-detail";

export default function HalamanDetailBerkas({ params }: PageProps<"/berkas/[id]">) {
  return (
    <HalamanAplikasi asal={params.then((p) => `/berkas/${p.id}`)} menu="register">
      {() => <IsiDetail params={params} />}
    </HalamanAplikasi>
  );
}

/**
 * Satu berkas dari database. Berkas yang baru dibuat di memori peramban
 * (serah terima, sampai Tahap 4) tetap tampil dari data di memori.
 */
async function IsiDetail({ params }: Pick<PageProps<"/berkas/[id]">, "params">) {
  const nomor = decodeURIComponent((await params).id);
  return (
    <DataHalamanAruna data={await ambilDataDetail(nomor)}>
      <TampilanDetail id={nomor} />
    </DataHalamanAruna>
  );
}
