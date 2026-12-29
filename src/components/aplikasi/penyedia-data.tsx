"use client";

import { createContext, use, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { Kalender } from "@/lib/alur/kalender";
import type { Berkas, DataAruna, HakAkses, Pengguna } from "@/lib/alur/tipe";
import { jalankanAksi, type Aksi, type HasilAksi } from "@/lib/data/aksi";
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
  /** Menjalankan aksi, memunculkan toast, dan mengembalikan hasilnya. */
  kirim: (aksi: Aksi) => HasilAksi;
};

/**
 * Perubahan yang baru tersimpan di memori peramban (sampai Tahap 4): berkas
 * yang dibuat atau diubah, dan bagian data lain yang diubah. Data dari server
 * tetap dipakai untuk semua yang tidak diubah.
 */
type Perubahan = {
  berkas: ReadonlyMap<string, Berkas>;
  lain: Partial<Omit<DataAruna, "berkas">>;
};

type NilaiKonteks = {
  identitas: Promise<IdentitasKlien | null>;
  perubahan: Perubahan;
  setPerubahan: (ubah: (lama: Perubahan) => Perubahan) => void;
  idPratinjau: string | null;
  setIdPratinjau: (id: string | null) => void;
};

const KonteksData = createContext<NilaiKonteks | null>(null);
const KonteksHalaman = createContext<DataHalaman | null>(null);

const TANPA_PERUBAHAN: Perubahan = { berkas: new Map(), lain: {} };

/**
 * Penyedia di layout aplikasi: identitas akun login (promise dari server,
 * dibaca di dalam <Suspense>), pilihan pratinjau, dan perubahan di memori.
 * Perubahan bertahan saat berpindah halaman dan hilang saat halaman dimuat ulang.
 */
export function PenyediaDataAruna({
  identitas,
  children,
}: {
  identitas: Promise<IdentitasKlien | null>;
  children: React.ReactNode;
}) {
  const [perubahan, setPerubahan] = useState<Perubahan>(TANPA_PERUBAHAN);
  const [idPratinjau, setIdPratinjau] = useState<string | null>(null);
  const nilai = useMemo(
    () => ({ identitas, perubahan, setPerubahan, idPratinjau, setIdPratinjau }),
    [identitas, perubahan, idPratinjau],
  );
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
  const { idPratinjau, perubahan } = useKonteks();
  const identitas = useIdentitas();
  if (!identitas) return null;
  const hakAksesMenu = perubahan.lain.hakAkses ?? identitas.hakAkses;
  const dipratinjau =
    PRATINJAU_AKTIF && idPratinjau ? identitas.pratinjau.find((u) => u.id === idPratinjau) : null;
  return { pengguna: dipratinjau ?? identitas.pengguna, hakAksesMenu };
}

/** Berkas dari server, ditimpa versi di memori, ditambah berkas baru dari memori. */
function gabungBerkas(dariServer: readonly Berkas[], lokal: ReadonlyMap<string, Berkas>): Berkas[] {
  const hasil = dariServer.map((b) => lokal.get(b.id) ?? b);
  const ada = new Set(dariServer.map((b) => b.id));
  for (const [id, b] of lokal) if (!ada.has(id)) hasil.push(b);
  return hasil;
}

/** Perubahan baru: bagian `sesudah` yang berbeda dari `sebelum`. */
function catatPerubahan(lama: Perubahan, sebelum: DataAruna, sesudah: DataAruna): Perubahan {
  const berkas = new Map(lama.berkas);
  const awal = new Map(sebelum.berkas.map((b) => [b.id, b]));
  for (const b of sesudah.berkas) if (awal.get(b.id) !== b) berkas.set(b.id, b);
  const lain = { ...lama.lain };
  for (const kunci of Object.keys(sesudah) as (keyof DataAruna)[]) {
    if (kunci !== "berkas" && sesudah[kunci] !== sebelum[kunci]) {
      Object.assign(lain, { [kunci]: sesudah[kunci] });
    }
  }
  return { berkas, lain };
}

/** Data dan aksi untuk isi halaman. Halaman sudah dijaga server, jadi identitas pasti ada. */
export function useDataAruna(): NilaiDataAruna {
  const { perubahan, setPerubahan, idPratinjau, setIdPratinjau } = useKonteks();
  const identitas = useIdentitas();
  const halaman = use(KonteksHalaman);
  const tampilan = usePenggunaTampilan();
  if (!identitas || !tampilan) throw new Error("Identitas pengguna tidak tersedia.");
  const { pengguna, hakAksesMenu } = tampilan;

  const data = useMemo<DataAruna>(() => {
    const dasar: DataAruna = {
      berkas: [],
      pengguna: [],
      pegawai: [],
      kegiatan: [],
      distrik: [],
      urutBerkas: 1,
      urutPengguna: 1,
      ...halaman,
      hakAkses: identitas.hakAkses,
    };
    return {
      ...dasar,
      ...perubahan.lain,
      berkas: gabungBerkas(dasar.berkas, perubahan.berkas),
    };
  }, [halaman, identitas.hakAkses, perubahan]);

  // Dua aksi beruntun sebelum render ulang memakai hasil aksi pertama.
  const terakhir = useRef<{ dasar: DataAruna; hasil: DataAruna } | null>(null);

  const kirim = useCallback(
    (aksi: Aksi) => {
      const sebelum = terakhir.current?.dasar === data ? terakhir.current.hasil : data;
      const hasil = jalankanAksi(sebelum, aksi, {
        oleh: pengguna,
        waktu: new Date().toISOString(),
      });
      if (hasil.ok) {
        terakhir.current = { dasar: data, hasil: hasil.data };
        setPerubahan((lama) => catatPerubahan(lama, sebelum, hasil.data));
        if (hasil.pesan) toast.success(hasil.pesan);
      } else {
        toast.error(hasil.pesan);
      }
      return hasil;
    },
    [data, pengguna, setPerubahan],
  );

  return {
    data,
    pengguna,
    hakAksesMenu,
    kalender: identitas.kalender,
    idPratinjau,
    pilihPengguna: setIdPratinjau,
    kirim,
  };
}
