import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { Wadah } from "@/components/wadah";
import { FormSerahTerima } from "./form-serah-terima";

export default function HalamanSerahTerima() {
  return (
    <HalamanAplikasi asal="/serah-terima/baru" menu="serah-terima">
      {(sekarang) => (
        <Wadah className="flex max-w-4xl flex-col gap-4 py-6">
          <div>
            <h2 className="text-xl font-medium">Catat serah terima berkas</h2>
            <p className="text-sm text-muted-foreground">
              Catat data berkas saat diterima dari pelaksana. Waktu dan penerima terekam otomatis.
              Batas pemasukan 5 hari kerja setelah surat tugas berakhir. Kelengkapan diperiksa di
              detail berkas setelah disimpan.
            </p>
          </div>
          <FormSerahTerima sekarang={sekarang} />
        </Wadah>
      )}
    </HalamanAplikasi>
  );
}
