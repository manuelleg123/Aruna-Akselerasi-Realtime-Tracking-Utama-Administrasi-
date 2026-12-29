import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { Wadah } from "@/components/wadah";
import { ambilDataReferensi } from "@/lib/data/basis-data";
import { TampilanReferensi } from "./tampilan-referensi";

/**
 * Data Referensi: kegiatan dan distrik tujuan (Tahap 7 issue backend). Hanya
 * Kasubbag Umum dan Administrator; haknya tetap di kode, bukan dari matriks
 * hak akses Panel Admin.
 */
export default function HalamanReferensi() {
  return (
    <HalamanAplikasi asal="/referensi" menu="referensi">
      {() => <IsiReferensi />}
    </HalamanAplikasi>
  );
}

async function IsiReferensi() {
  const data = await ambilDataReferensi();
  return (
    <Wadah className="flex flex-col gap-6 py-6">
      <div>
        <h2 className="text-xl font-medium">Kelola kegiatan dan distrik tujuan</h2>
        <p className="text-sm text-muted-foreground">
          Pilihan di form serah terima berasal dari sini. Data tidak dihapus: yang tidak dipakai
          lagi dinonaktifkan agar berkas lama tetap utuh. Semua perubahan langsung tersimpan.
        </p>
      </div>
      <TampilanReferensi data={data} />
    </Wadah>
  );
}
