"use client";

import { CalendarRange, MapPin } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { jalankanAksiReferensi, type HasilAksiReferensi } from "@/lib/data/aksi-referensi-server";
import { LABEL_REFERENSI, type BarisReferensi } from "@/lib/data/aturan-referensi";
import type { AksiReferensi, JenisReferensi } from "@/lib/validasi/aksi-referensi";
import { DaftarReferensi } from "./daftar-referensi";

export type JalankanReferensi = (aksi: AksiReferensi, kunci: string) => Promise<HasilAksiReferensi>;

const IKON = { kegiatan: CalendarRange, tujuan: MapPin } as const;

/**
 * Dua tab, Kegiatan dan Distrik Tujuan, dengan komponen dan aturan yang sama.
 * Aksi dikirim ke server satu per satu (antrean), dengan toast hasilnya; sesudah
 * berhasil, server memuat ulang data halaman. Tab yang dipilih tetap.
 */
export function TampilanReferensi({ data }: { data: Record<JenisReferensi, BarisReferensi[]> }) {
  const antrean = useRef<Promise<unknown>>(Promise.resolve());
  const [sedang, setSedang] = useState<string | null>(null);

  const jalankan = useCallback<JalankanReferensi>((aksi, kunci) => {
    const tugas = antrean.current.then(async (): Promise<HasilAksiReferensi> => {
      setSedang(kunci);
      try {
        const hasil = await jalankanAksiReferensi(aksi);
        if (hasil.ok) toast.success(hasil.pesan);
        else toast.error(hasil.pesan);
        return hasil;
      } catch {
        const pesan = "Gagal menghubungi server. Periksa koneksi lalu coba lagi.";
        toast.error(pesan);
        return { ok: false, pesan };
      } finally {
        setSedang(null);
      }
    });
    antrean.current = tugas.catch(() => {});
    return tugas;
  }, []);

  return (
    <Tabs defaultValue="kegiatan">
      <TabsList>
        {(["kegiatan", "tujuan"] as const).map((jenis) => {
          const Ikon = IKON[jenis];
          return (
            <TabsTrigger key={jenis} value={jenis}>
              <Ikon aria-hidden />
              {LABEL_REFERENSI[jenis].judul}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {(["kegiatan", "tujuan"] as const).map((jenis) => (
        <TabsContent key={jenis} value={jenis}>
          <DaftarReferensi jenis={jenis} daftar={data[jenis]} jalankan={jalankan} sedang={sedang} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
