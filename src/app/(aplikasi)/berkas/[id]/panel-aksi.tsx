"use client";

import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { panelAksi } from "@/lib/alur/aksi";
import type { Berkas } from "@/lib/alur/tipe";

const VARIAN = { utama: "default", biasa: "secondary", bahaya: "destructive" } as const;

/**
 * Tombol aksi berkas untuk pengguna yang sedang dipakai. Pengguna yang tidak
 * berhak melihat teks keterangan, bukan tombol. PPSPM menulis catatan untuk
 * pelaksana sebelum bisa mengembalikan berkas.
 */
export function PanelAksi({ berkas }: { berkas: Berkas }) {
  const { pengguna, kirim } = useDataAruna();
  const [catatan, setCatatan] = useState("");
  const panel = panelAksi(pengguna, berkas);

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
                disabled={!t.aktif || (perluCatatan && !catatan.trim())}
                onClick={() => {
                  const hasil = kirim({
                    jenis: "berkas",
                    id: berkas.id,
                    aksi: t.jenis,
                    ...(perluCatatan && { catatan }),
                  });
                  if (hasil.ok && perluCatatan) setCatatan("");
                }}
              >
                {t.label}
              </Button>
            );
          })}
        </div>
      )}
      {panel.petunjuk && <p className="text-sm text-muted-foreground">{panel.petunjuk}</p>}
      {panel.keterangan && <p className="text-sm text-muted-foreground">{panel.keterangan}</p>}
    </section>
  );
}
