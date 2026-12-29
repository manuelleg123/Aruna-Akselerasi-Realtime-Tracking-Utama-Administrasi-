import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import { Wadah } from "@/components/wadah";
import { ambilDataSerahTerima, ambilKalender } from "@/lib/data/basis-data";
import { FormSerahTerima } from "./form-serah-terima";

export default function HalamanSerahTerima() {
  return (
    <HalamanAplikasi asal="/serah-terima/baru" menu="serah-terima">
      {(sekarang) => <IsiSerahTerima sekarang={sekarang} />}
    </HalamanAplikasi>
  );
}

/** Pelaksana, kegiatan, dan tujuan yang aktif dari database. */
async function IsiSerahTerima({ sekarang }: { sekarang: string }) {
  const [data, kalender] = await Promise.all([ambilDataSerahTerima(sekarang), ambilKalender()]);
  return (
    <DataHalamanAruna data={data}>
      <Wadah className="flex max-w-4xl flex-col gap-4 py-6">
        <div>
          <h2 className="text-xl font-medium">Catat serah terima berkas</h2>
          <p className="text-sm text-muted-foreground">
            Catat data berkas saat diterima dari pelaksana. Waktu dan penerima terekam otomatis.
            Batas pemasukan {kalender.batas.pemasukan} hari kerja setelah surat tugas berakhir.
            Kelengkapan diperiksa di detail berkas setelah disimpan.
          </p>
        </div>
        <FormSerahTerima sekarang={sekarang} />
      </Wadah>
    </DataHalamanAruna>
  );
}
