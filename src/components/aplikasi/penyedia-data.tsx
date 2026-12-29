"use client";

import { createContext, use, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { DataAruna, HakAkses, Pengguna } from "@/lib/alur/tipe";
import { jalankanAksi, type Aksi, type HasilAksi } from "@/lib/data/aksi";
import { buatDataAwal } from "@/lib/data/dummy";
import type { IdentitasKlien } from "@/lib/data/identitas";

/**
 * Pratinjau role hanya di mode pengembangan (`npm run dev`) sampai Tahap 6
 * issue backend: berpindah ke pengguna dummy agar tampilan tiap role bisa
 * direview. Pratinjau hanya mengubah tampilan di peramban; server tetap
 * memeriksa hak menu menurut akun yang login.
 */
export const PRATINJAU_AKTIF = process.env.NODE_ENV !== "production";

type NilaiDataAruna = {
  data: DataAruna;
  /** Pengguna yang sedang dipakai: akun login, atau pengguna dummy saat pratinjau. */
  pengguna: Pengguna;
  /** Hak akses untuk menu: dari database, atau data dummy saat pratinjau. */
  hakAksesMenu: HakAkses;
  /** Id pengguna dummy yang dipratinjau, `null` = akun login. */
  idPratinjau: string | null;
  pilihPengguna: (id: string | null) => void;
  /** Menjalankan aksi, memunculkan toast, dan mengembalikan hasilnya. */
  kirim: (aksi: Aksi) => HasilAksi;
};

type NilaiKonteks = {
  identitas: Promise<IdentitasKlien | null>;
  data: DataAruna;
  setData: (data: DataAruna) => void;
  dataRef: React.RefObject<DataAruna>;
  idPratinjau: string | null;
  setIdPratinjau: (id: string | null) => void;
};

const KonteksData = createContext<NilaiKonteks | null>(null);

/**
 * Menyimpan data dummy di sisi klien selama halaman terbuka (sampai Tahap 3
 * issue backend). Identitas akun login datang dari server sebagai promise dan
 * dibaca di dalam <Suspense> oleh komponen yang membutuhkannya.
 */
export function PenyediaDataAruna({
  identitas,
  children,
}: {
  identitas: Promise<IdentitasKlien | null>;
  children: React.ReactNode;
}) {
  const [data, setDataState] = useState(buatDataAwal);
  const [idPratinjau, setIdPratinjau] = useState<string | null>(null);
  // Ref agar dua aksi beruntun memakai data terbaru.
  const dataRef = useRef(data);
  const setData = useCallback((baru: DataAruna) => {
    dataRef.current = baru;
    setDataState(baru);
  }, []);

  const nilai = useMemo(
    () => ({ identitas, data, setData, dataRef, idPratinjau, setIdPratinjau }),
    [identitas, data, setData, idPratinjau],
  );
  return <KonteksData value={nilai}>{children}</KonteksData>;
}

function useKonteks(): NilaiKonteks {
  const nilai = use(KonteksData);
  if (!nilai) throw new Error("Hook ini harus dipakai di dalam PenyediaDataAruna.");
  return nilai;
}

/**
 * Identitas akun login, atau `null` bila akun belum boleh memakai aplikasi.
 * Menunda render sampai identitas terbaca, jadi panggil di dalam <Suspense>.
 */
export function useIdentitas(): IdentitasKlien | null {
  return use(useKonteks().identitas);
}

/** Pengguna dan hak akses yang dipakai tampilan, atau `null` tanpa identitas. */
export function usePenggunaTampilan(): { pengguna: Pengguna; hakAksesMenu: HakAkses } | null {
  const { data, idPratinjau } = useKonteks();
  const identitas = useIdentitas();
  if (PRATINJAU_AKTIF && idPratinjau) {
    const dummy = data.pengguna.find((u) => u.id === idPratinjau);
    if (dummy) return { pengguna: dummy, hakAksesMenu: data.hakAkses };
  }
  return identitas && { pengguna: identitas.pengguna, hakAksesMenu: identitas.hakAkses };
}

/** Data dan aksi untuk isi halaman. Halaman sudah dijaga server, jadi identitas pasti ada. */
export function useDataAruna(): NilaiDataAruna {
  const { data, setData, dataRef, idPratinjau, setIdPratinjau } = useKonteks();
  const tampilan = usePenggunaTampilan();
  if (!tampilan) throw new Error("Identitas pengguna tidak tersedia.");
  const { pengguna, hakAksesMenu } = tampilan;

  const kirim = useCallback(
    (aksi: Aksi) => {
      const hasil = jalankanAksi(dataRef.current, aksi, {
        oleh: pengguna,
        waktu: new Date().toISOString(),
      });
      if (hasil.ok) {
        setData(hasil.data);
        if (hasil.pesan) toast.success(hasil.pesan);
      } else {
        toast.error(hasil.pesan);
      }
      return hasil;
    },
    [dataRef, pengguna, setData],
  );

  return { data, pengguna, hakAksesMenu, idPratinjau, pilihPengguna: setIdPratinjau, kirim };
}
