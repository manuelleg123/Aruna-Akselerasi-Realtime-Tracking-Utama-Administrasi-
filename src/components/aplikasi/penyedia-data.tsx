"use client";

import { createContext, use, useMemo } from "react";
import type { Kalender } from "@/lib/alur/kalender";
import type { DataAruna, HakAkses, Pengguna } from "@/lib/alur/tipe";
import type { DataHalaman } from "@/lib/data/basis-data";
import type { IdentitasKlien } from "@/lib/data/identitas";

type NilaiDataAruna = {
  data: DataAruna;
  /** Akun yang login. */
  pengguna: Pengguna;
  /** Hak akses untuk menu. */
  hakAksesMenu: HakAkses;
  /** Hari libur dan batas waktu dari tabel, untuk hitungan hari kerja di peramban. */
  kalender: Kalender;
};

const KonteksIdentitas = createContext<Promise<IdentitasKlien | null> | null>(null);
const KonteksHalaman = createContext<DataHalaman | null>(null);

/**
 * Penyedia di layout aplikasi: identitas akun login (promise dari server,
 * dibaca di dalam <Suspense>). Tidak ada data yang disimpan di memori
 * peramban: semua perubahan lewat server action, lalu data halaman dimuat
 * ulang dari server.
 */
export function PenyediaDataAruna({
  identitas,
  children,
}: {
  identitas: Promise<IdentitasKlien | null>;
  children: React.ReactNode;
}) {
  return <KonteksIdentitas value={identitas}>{children}</KonteksIdentitas>;
}

/** Data halaman dari server untuk isi halaman di bawahnya. */
export function DataHalamanAruna({
  data,
  children,
}: {
  data: DataHalaman;
  children: React.ReactNode;
}) {
  return <KonteksHalaman value={data}>{children}</KonteksHalaman>;
}

/**
 * Identitas akun login, atau `null` bila akun belum boleh memakai aplikasi.
 * Menunda render sampai identitas terbaca, jadi panggil di dalam <Suspense>.
 */
export function useIdentitas(): IdentitasKlien | null {
  const identitas = use(KonteksIdentitas);
  if (!identitas) throw new Error("Hook ini harus dipakai di dalam PenyediaDataAruna.");
  return use(identitas);
}

/** Data untuk isi halaman. Halaman sudah dijaga server, jadi identitas pasti ada. */
export function useDataAruna(): NilaiDataAruna {
  const identitas = useIdentitas();
  const halaman = use(KonteksHalaman);
  if (!identitas) throw new Error("Identitas pengguna tidak tersedia.");

  const data = useMemo<DataAruna>(
    () => ({
      berkas: [],
      pengguna: [],
      pegawai: [],
      kegiatan: [],
      distrik: [],
      urutBerkas: 1,
      urutPengguna: 1,
      ...halaman,
      hakAkses: identitas.hakAkses,
    }),
    [halaman, identitas.hakAkses],
  );

  return {
    data,
    pengguna: identitas.pengguna,
    hakAksesMenu: identitas.hakAkses,
    kalender: identitas.kalender,
  };
}
