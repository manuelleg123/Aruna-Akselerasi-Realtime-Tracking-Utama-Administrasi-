"use client";

import { createContext, use, useMemo, useState } from "react";
import type { Kalender } from "@/lib/alur/kalender";
import type { DataAruna, HakAkses, Pengguna } from "@/lib/alur/tipe";
import type { DataHalaman } from "@/lib/data/basis-data";
import type { IdentitasKlien } from "@/lib/data/identitas";

/**
 * Pratinjau role hanya di mode pengembangan (`npm run dev`) sampai Tahap 6
 * issue backend: berpindah ke pegawai lain agar tampilan tiap role bisa
 * direview. Pratinjau hanya mengubah tampilan di peramban; server tetap
 * memeriksa hak menu dan membatasi data menurut akun yang login.
 */
export const PRATINJAU_AKTIF = process.env.NODE_ENV !== "production";

type NilaiDataAruna = {
  data: DataAruna;
  /** Pengguna yang sedang dipakai: akun login, atau pegawai lain saat pratinjau. */
  pengguna: Pengguna;
  /** Hak akses untuk menu. */
  hakAksesMenu: HakAkses;
  /** Hari libur dan batas waktu dari tabel, untuk hitungan hari kerja di peramban. */
  kalender: Kalender;
  /** Id pengguna yang dipratinjau, `null` = akun login. */
  idPratinjau: string | null;
  pilihPengguna: (id: string | null) => void;
};

type NilaiKonteks = {
  identitas: Promise<IdentitasKlien | null>;
  idPratinjau: string | null;
  setIdPratinjau: (id: string | null) => void;
};

const KonteksData = createContext<NilaiKonteks | null>(null);
const KonteksHalaman = createContext<DataHalaman | null>(null);

/**
 * Penyedia di layout aplikasi: identitas akun login (promise dari server,
 * dibaca di dalam <Suspense>) dan pilihan pratinjau. Tidak ada data yang
 * disimpan di memori peramban: semua perubahan lewat server action, lalu data
 * halaman dimuat ulang dari server.
 */
export function PenyediaDataAruna({
  identitas,
  children,
}: {
  identitas: Promise<IdentitasKlien | null>;
  children: React.ReactNode;
}) {
  const [idPratinjau, setIdPratinjau] = useState<string | null>(null);
  const nilai = useMemo(() => ({ identitas, idPratinjau, setIdPratinjau }), [identitas, idPratinjau]);
  return <KonteksData value={nilai}>{children}</KonteksData>;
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

/** Pilihan pratinjau role (mode pengembangan). */
export function usePratinjau(): { idPratinjau: string | null; pilihPengguna: (id: string | null) => void } {
  const { idPratinjau, setIdPratinjau } = useKonteks();
  return { idPratinjau, pilihPengguna: setIdPratinjau };
}

/** Pengguna dan hak akses yang dipakai tampilan, atau `null` tanpa identitas. */
export function usePenggunaTampilan(): { pengguna: Pengguna; hakAksesMenu: HakAkses } | null {
  const { idPratinjau } = useKonteks();
  const identitas = useIdentitas();
  if (!identitas) return null;
  const dipratinjau =
    PRATINJAU_AKTIF && idPratinjau ? identitas.pratinjau.find((u) => u.id === idPratinjau) : null;
  return { pengguna: dipratinjau ?? identitas.pengguna, hakAksesMenu: identitas.hakAkses };
}

/** Data untuk isi halaman. Halaman sudah dijaga server, jadi identitas pasti ada. */
export function useDataAruna(): NilaiDataAruna {
  const { idPratinjau, setIdPratinjau } = useKonteks();
  const identitas = useIdentitas();
  const halaman = use(KonteksHalaman);
  const tampilan = usePenggunaTampilan();
  if (!identitas || !tampilan) throw new Error("Identitas pengguna tidak tersedia.");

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
    pengguna: tampilan.pengguna,
    hakAksesMenu: tampilan.hakAksesMenu,
    kalender: identitas.kalender,
    idPratinjau,
    pilihPengguna: setIdPratinjau,
  };
}
