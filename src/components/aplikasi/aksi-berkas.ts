"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { jalankanAksiBerkas, type HasilAksiBerkas } from "@/lib/data/aksi-server";
import type { AksiBerkas } from "@/lib/validasi/aksi-berkas";

/**
 * Menjalankan aksi berkas lewat server action. Panggilan dijalankan berurutan
 * (yang kedua menunggu yang pertama selesai), agar misalnya catatan PPK yang
 * baru diketik tersimpan sebelum tombol pengembalian diproses. Sesudah
 * berhasil atau konflik, server memuat ulang data halaman.
 *
 * `sedang` berisi kunci aksi yang sedang diproses, untuk keadaan tombol.
 */
export function useAksiBerkas() {
  const antrean = useRef<Promise<unknown>>(Promise.resolve());
  const [sedang, setSedang] = useState<string | null>(null);
  const [jumlah, setJumlah] = useState(0);

  const jalankan = useCallback(
    (
      aksi: AksiBerkas,
      opsi: {
        versi?: number;
        kunci?: string;
        /** Tanpa toast sukses. */
        diam?: boolean;
        /** Tanpa toast gagal: pemanggil menampilkan pesannya sendiri. */
        diamGagal?: boolean;
      } = {},
    ) => {
      const tugas = antrean.current.then(async (): Promise<HasilAksiBerkas> => {
        setJumlah((n) => n + 1);
        setSedang(opsi.kunci ?? aksi.jenis);
        try {
          const hasil = await jalankanAksiBerkas(aksi, opsi.versi);
          if (!hasil.ok) {
            if (!opsi.diamGagal) toast.error(hasil.pesan);
          }
          else if (hasil.pesan && !opsi.diam) toast.success(hasil.pesan);
          return hasil;
        } catch {
          const pesan = "Gagal menghubungi server. Periksa koneksi lalu coba lagi.";
          if (!opsi.diamGagal) toast.error(pesan);
          return { ok: false, pesan };
        } finally {
          setJumlah((n) => n - 1);
          setSedang(null);
        }
      });
      antrean.current = tugas.catch(() => {});
      return tugas;
    },
    [],
  );

  return { jalankan, sedang, sibuk: jumlah > 0 };
}
