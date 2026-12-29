"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { panelAksi } from "@/lib/alur/aksi";
import type { Berkas } from "@/lib/alur/tipe";
import type { HasilAksiBerkas } from "@/lib/data/aksi-server";
import type { AksiBerkas } from "@/lib/validasi/aksi-berkas";
import { setelahCatatanTersimpan, type HasilSimpanSemua } from "./penyimpan-catatan";

const VARIAN = { utama: "default", biasa: "secondary", bahaya: "destructive" } as const;

/**
 * Tombol aksi berkas. Pengguna yang tidak berhak melihat teks keterangan,
 * bukan tombol. PPSPM menulis catatan untuk pelaksana sebelum bisa
 * mengembalikan berkas. Hak, pelaku, dan waktu diperiksa ulang di server.
 */
export function PanelAksi({
  berkas,
  jalankan,
  sedang,
  sebelumAksi,
}: {
  berkas: Berkas;
  jalankan: (aksi: AksiBerkas, opsi?: { versi?: number; kunci?: string }) => Promise<HasilAksiBerkas>;
  /** Kunci aksi yang sedang diproses, `null` bila tidak ada. */
  sedang: string | null;
  /**
   * Menyimpan catatan PPK yang belum tersimpan dan menunggu hasilnya. Bila
   * gagal, tombol tidak dijalankan.
   */
  sebelumAksi?: () => Promise<HasilSimpanSemua>;
}) {
  const { pengguna } = useDataAruna();
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState<string | null>(null);
  const panel = panelAksi(pengguna, berkas);
  // Simpan catatan PPK di latar tidak mengunci tombol.
  const sibuk = menyimpan !== null || (sedang !== null && !sedang.startsWith("catatan-"));

  if (panel.tombol.length === 0 && !panel.keterangan) return null;

  return (
    <section aria-label="Tindakan" className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4">
      {panel.catatanPPSPM && (
        <Field>
          <FieldLabel htmlFor="catatan-ppspm">Catatan untuk pelaksana</FieldLabel>
          <Textarea
            id="catatan-ppspm"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            placeholder="Isi bila berkas dikembalikan, mis. kode akun pada kuitansi tidak sesuai DIPA"
          />
          <FieldDescription>
            Wajib diisi untuk mengembalikan berkas. Tampil ke pelaksana.
          </FieldDescription>
        </Field>
      )}
      {panel.tombol.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {panel.tombol.map((t) => {
            const perluCatatan = t.jenis === "kembalikanPPSPM";
            return (
              <Button
                key={t.jenis}
                variant={VARIAN[t.gaya]}
                disabled={!t.aktif || sibuk || (perluCatatan && !catatan.trim())}
                aria-busy={sedang === t.jenis || menyimpan === t.jenis}
                onClick={async () => {
                  setGalat(null);
                  setMenyimpan(t.jenis);
                  // Catatan PPK harus tersimpan dulu; bila gagal, tombol tidak dijalankan.
                  const h = await setelahCatatanTersimpan(sebelumAksi, () => {
                    setMenyimpan(null);
                    return jalankan(
                      {
                        jenis: "berkas",
                        id: berkas.id,
                        aksi: t.jenis,
                        ...(perluCatatan && { catatan }),
                      },
                      // Versi = berkas yang sedang dilihat; ditolak bila sudah diubah orang lain.
                      { versi: berkas.riwayat.length, kunci: t.jenis },
                    );
                  });
                  setMenyimpan(null);
                  if (!h.tersimpan) {
                    setGalat(h.pesan);
                    toast.error(h.pesan);
                    return;
                  }
                  if (h.hasil.ok && perluCatatan) setCatatan("");
                }}
              >
                {sedang === t.jenis || menyimpan === t.jenis ? "Memproses..." : t.label}
              </Button>
            );
          })}
        </div>
      )}
      {galat && (
        <p role="alert" className="text-sm text-destructive">
          {galat}
        </p>
      )}
      {panel.petunjuk && <p className="text-sm text-muted-foreground">{panel.petunjuk}</p>}
      {panel.keterangan && <p className="text-sm text-muted-foreground">{panel.keterangan}</p>}
    </section>
  );
}
