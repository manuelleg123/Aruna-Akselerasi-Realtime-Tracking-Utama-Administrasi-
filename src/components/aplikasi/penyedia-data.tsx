"use client";

import { createContext, use, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { DataAruna, Pengguna } from "@/lib/alur/tipe";
import { jalankanAksi, type Aksi, type HasilAksi } from "@/lib/data/aksi";
import { buatDataAwal, PENGGUNA_PRATINJAU_AWAL } from "@/lib/data/dummy";

/**
 * Pratinjau role hanya untuk pengembangan: berpindah antar pengguna dummy
 * agar tampilan tiap role bisa direview tanpa membuat akun. Bisa dinyalakan
 * di build produksi untuk review dengan NEXT_PUBLIC_PRATINJAU_ROLE=true.
 * Dihapus saat peran Better Auth final selesai.
 */
export const PRATINJAU_AKTIF =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_PRATINJAU_ROLE === "true";

type NilaiDataAruna = {
  data: DataAruna;
  /** Pengguna yang sedang dipakai (dari pratinjau role). */
  pengguna: Pengguna;
  pilihPengguna: (id: string) => void;
  /** Menjalankan aksi, memunculkan toast, dan mengembalikan hasilnya. */
  kirim: (aksi: Aksi) => HasilAksi;
};

const KonteksData = createContext<NilaiDataAruna | null>(null);

/**
 * Menyimpan data dummy di sisi klien selama halaman terbuka. Semua aksi
 * mengubah data ini lewat `jalankanAksi`; data kembali seperti awal setelah
 * halaman dimuat ulang.
 */
export function PenyediaDataAruna({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(buatDataAwal);
  const [idPengguna, setIdPengguna] = useState(PENGGUNA_PRATINJAU_AWAL);
  // Ref agar dua aksi beruntun memakai data terbaru.
  const dataRef = useRef(data);

  const pengguna =
    data.pengguna.find((u) => u.id === idPengguna) ??
    data.pengguna.find((u) => u.role === "admin")!;

  const kirim = useCallback(
    (aksi: Aksi) => {
      const hasil = jalankanAksi(dataRef.current, aksi, {
        oleh: pengguna,
        waktu: new Date().toISOString(),
      });
      if (hasil.ok) {
        dataRef.current = hasil.data;
        setData(hasil.data);
        if (hasil.pesan) toast.success(hasil.pesan);
      } else {
        toast.error(hasil.pesan);
      }
      return hasil;
    },
    [pengguna],
  );

  const nilai = useMemo(
    () => ({ data, pengguna, pilihPengguna: setIdPengguna, kirim }),
    [data, pengguna, kirim],
  );

  return <KonteksData value={nilai}>{children}</KonteksData>;
}

export function useDataAruna(): NilaiDataAruna {
  const nilai = use(KonteksData);
  if (!nilai) throw new Error("useDataAruna harus dipakai di dalam PenyediaDataAruna.");
  return nilai;
}
