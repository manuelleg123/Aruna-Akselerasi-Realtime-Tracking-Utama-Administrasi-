"use client";

import { Copy, KeyRound } from "lucide-react";
import { createContext, use, useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Pengguna } from "@/lib/alur/tipe";
import { jalankanAksiAdmin, type HasilAksiAdmin } from "@/lib/data/aksi-admin-server";
import type { InfoAkun } from "@/lib/data/basis-data";
import type { AksiAdmin } from "@/lib/validasi/aksi-admin";

type NilaiAdmin = {
  /** Status akun per id pengguna. */
  akun: ReadonlyMap<string, InfoAkun>;
  /** Pengguna aktif: calon penunjukan, Administrator, dan hitungan per role. */
  penggunaAktif: Pengguna[];
  /** Menjalankan aksi Panel Admin di server, berurutan, dengan toast. */
  jalankan: (aksi: AksiAdmin, kunci?: string) => Promise<HasilAksiAdmin>;
  /** Kunci aksi yang sedang diproses, `null` bila tidak ada. */
  sedang: string | null;
};

const KonteksAdmin = createContext<NilaiAdmin | null>(null);

export function useAdmin(): NilaiAdmin {
  const nilai = use(KonteksAdmin);
  if (!nilai) throw new Error("useAdmin harus dipakai di dalam PenyediaAdmin.");
  return nilai;
}

type Sandi = NonNullable<Extract<HasilAksiAdmin, { ok: true }>["kataSandi"]>;

/**
 * Penyedia Panel Admin: status akun dari server dan pemanggil server action.
 * Semua perubahan disimpan di server; sesudah berhasil, server memuat ulang
 * data halaman. Kata sandi awal dari tambah pengguna atau reset ditampilkan
 * sekali di dialog dan hanya hidup di memori komponen ini sampai dialog ditutup.
 */
export function PenyediaAdmin({ akun, children }: { akun: InfoAkun[]; children: React.ReactNode }) {
  const { data } = useDataAruna();
  const antrean = useRef<Promise<unknown>>(Promise.resolve());
  const [sedang, setSedang] = useState<string | null>(null);
  const [sandi, setSandi] = useState<Sandi | null>(null);

  const peta = useMemo(() => new Map(akun.map((a) => [a.id, a])), [akun]);
  const penggunaAktif = useMemo(
    () => data.pengguna.filter((u) => peta.get(u.id)?.aktif),
    [data.pengguna, peta],
  );

  const jalankan = useCallback((aksi: AksiAdmin, kunci?: string) => {
    const tugas = antrean.current.then(async (): Promise<HasilAksiAdmin> => {
      setSedang(kunci ?? aksi.jenis);
      try {
        const hasil = await jalankanAksiAdmin(aksi);
        if (!hasil.ok) toast.error(hasil.pesan);
        else {
          if (hasil.pesan) toast.success(hasil.pesan);
          if (hasil.kataSandi) setSandi(hasil.kataSandi);
        }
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

  const nilai = useMemo(
    () => ({ akun: peta, penggunaAktif, jalankan, sedang }),
    [peta, penggunaAktif, jalankan, sedang],
  );

  return (
    <KonteksAdmin value={nilai}>
      {children}
      <DialogKataSandi sandi={sandi} onTutup={() => setSandi(null)} />
    </KonteksAdmin>
  );
}

/** Kata sandi awal, ditampilkan satu kali. Setelah ditutup tidak bisa dilihat lagi. */
function DialogKataSandi({ sandi, onTutup }: { sandi: Sandi | null; onTutup: () => void }) {
  return (
    <Dialog open={sandi !== null} onOpenChange={(buka) => !buka && onTutup()} disablePointerDismissal>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5" aria-hidden />
            Kata sandi awal
          </DialogTitle>
          <DialogDescription>
            Untuk {sandi?.nama} (@{sandi?.username}). Kata sandi ini hanya ditampilkan sekali.
            Sampaikan langsung ke pegawainya; ia wajib menggantinya saat pertama masuk.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-3">
          <code className="flex-1 font-mono text-lg tracking-wider select-all" aria-label="Kata sandi awal">
            {sandi?.kataSandi}
          </code>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={async () => {
              if (!sandi) return;
              try {
                await navigator.clipboard.writeText(sandi.kataSandi);
                toast.success("Kata sandi disalin.");
              } catch {
                toast.error("Tidak bisa menyalin. Pilih teksnya lalu salin manual.");
              }
            }}
          >
            <Copy />
            Salin
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" onClick={onTutup}>
            Sudah dicatat, tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
