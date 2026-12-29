"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Berkas, KodePemeriksaan } from "@/lib/alur/tipe";
import type { HasilAksiBerkas } from "@/lib/data/aksi-server";
import type { AksiBerkas } from "@/lib/validasi/aksi-berkas";
import { PenyimpanCatatanPPK, pesanGagalSimpan, type HasilSimpanSemua } from "./penyimpan-catatan";

/** Jeda setelah berhenti mengetik sebelum catatan disimpan. */
const JEDA_SIMPAN = 800;

type Jalankan = (
  aksi: AksiBerkas,
  opsi?: { versi?: number; kunci?: string; diam?: boolean; diamGagal?: boolean },
) => Promise<HasilAksiBerkas>;

type Draf = { versi: number; isi: Partial<Record<KodePemeriksaan, string>> };

/**
 * Catatan PPK per butir yang sedang diketik. Disimpan ke server setelah
 * berhenti mengetik (`JEDA_SIMPAN`) atau saat isian ditinggalkan. Sebelum
 * tombol perpindahan status diproses, `simpanSemua` menyimpan semua draf dan
 * menunggu semua penyimpanan, termasuk yang masih berjalan; bila ada yang
 * gagal, tombol tidak dijalankan. Teks yang diketik tidak pernah dihapus karena
 * gagal disimpan. Draf berlaku untuk versi berkas saat diketik; setelah status
 * berubah, isian kembali mengikuti data server.
 */
export function useDrafCatatanPPK(berkas: Berkas | null, jalankan: Jalankan) {
  const versi = berkas?.riwayat.length ?? 0;
  const [draf, setDraf] = useState<Draf>({ versi, isi: {} });
  const drafRef = useRef(draf);
  const timer = useRef<Partial<Record<KodePemeriksaan, ReturnType<typeof setTimeout>>>>({});
  const berkasRef = useRef(berkas);
  const penyimpanRef = useRef<{ versi: number; penyimpan: PenyimpanCatatanPPK } | null>(null);
  useEffect(() => {
    berkasRef.current = berkas;
    drafRef.current = draf;
  });
  useEffect(() => {
    const t = timer.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  /** Penyimpan untuk versi berkas sekarang (baru setiap kali status berubah). */
  const penyimpan = useCallback(() => {
    const b = berkasRef.current;
    const v = b?.riwayat.length ?? 0;
    if (penyimpanRef.current?.versi !== v) {
      const id = b?.id ?? "";
      penyimpanRef.current = {
        versi: v,
        penyimpan: new PenyimpanCatatanPPK((kode, catatan) =>
          jalankan(
            { jenis: "isiPemeriksaan", id, kode, catatan },
            // Pesan gagal ditampilkan pemanggil, dengan penjelasan yang lebih lengkap.
            { kunci: `catatan-${kode}`, diam: true, diamGagal: true },
          ),
        ),
      };
    }
    return penyimpanRef.current.penyimpan;
  }, [jalankan]);

  /** Draf untuk versi berkas sekarang. */
  const drafSekarang = useCallback(() => {
    const b = berkasRef.current;
    const d = drafRef.current;
    return b && d.versi === b.riwayat.length ? d.isi : {};
  }, []);
  /** Catatan yang sudah tersimpan di server untuk satu butir. */
  const tersimpan = useCallback(
    (kode: KodePemeriksaan) => berkasRef.current?.pemeriksaan[kode].catatan ?? "",
    [],
  );

  /** Simpan satu butir di latar (jeda mengetik atau isian ditinggalkan). */
  const simpan = useCallback(
    (kode: KodePemeriksaan) => {
      clearTimeout(timer.current[kode]);
      if (!berkasRef.current) return;
      void penyimpan()
        .simpan(kode, drafSekarang()[kode], tersimpan(kode))
        .then((hasil) => {
          if (!hasil.ok) toast.error(pesanGagalSimpan([{ kode, pesan: hasil.pesan }]));
        });
    },
    [penyimpan, drafSekarang, tersimpan],
  );

  const ubah = useCallback(
    (kode: KodePemeriksaan, teks: string) => {
      const v = berkasRef.current?.riwayat.length ?? 0;
      const baru: Draf = {
        versi: v,
        isi: { ...(drafRef.current.versi === v ? drafRef.current.isi : {}), [kode]: teks },
      };
      drafRef.current = baru;
      setDraf(baru);
      clearTimeout(timer.current[kode]);
      timer.current[kode] = setTimeout(() => simpan(kode), JEDA_SIMPAN);
    },
    [simpan],
  );

  /**
   * Simpan semua draf sekarang dan tunggu semua penyimpanan selesai, termasuk
   * yang masih berjalan. Gagal bila ada satu butir saja yang gagal disimpan.
   */
  const simpanSemua = useCallback((): Promise<HasilSimpanSemua> => {
    Object.values(timer.current).forEach(clearTimeout);
    if (!berkasRef.current) return Promise.resolve({ ok: true });
    return penyimpan().simpanSemua(drafSekarang(), tersimpan);
  }, [penyimpan, drafSekarang, tersimpan]);

  /** Berkas dengan catatan draf untuk ditampilkan. */
  const tampil =
    berkas && draf.versi === versi && Object.keys(draf.isi).length > 0
      ? {
          ...berkas,
          pemeriksaan: Object.fromEntries(
            Object.entries(berkas.pemeriksaan).map(([kode, butir]) => {
              const teks = draf.isi[kode as KodePemeriksaan];
              return [kode, teks === undefined ? butir : { ...butir, catatan: teks }];
            }),
          ) as Berkas["pemeriksaan"],
        }
      : berkas;

  return { tampil, ubah, simpan, simpanSemua };
}
