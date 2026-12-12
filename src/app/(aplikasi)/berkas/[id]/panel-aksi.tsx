"use client";

import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import { panelAksi } from "@/lib/alur/aksi";
import type { Berkas } from "@/lib/alur/tipe";

const VARIAN = { utama: "default", biasa: "secondary", bahaya: "destructive" } as const;

/**
 * Tombol aksi berkas untuk pengguna yang sedang dipakai. Pengguna yang tidak
 * berhak melihat teks keterangan, bukan tombol.
 */
export function PanelAksi({ berkas }: { berkas: Berkas }) {
  const { pengguna, kirim } = useDataAruna();
  const panel = panelAksi(pengguna, berkas);

  if (panel.tombol.length === 0 && !panel.keterangan) return null;

  return (
    <section aria-label="Tindakan" className="flex flex-col gap-2 rounded-lg bg-muted/50 p-4">
      {panel.tombol.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {panel.tombol.map((t) => (
            <Button
              key={t.jenis}
              variant={VARIAN[t.gaya]}
              disabled={!t.aktif}
              onClick={() => kirim({ jenis: "berkas", id: berkas.id, aksi: t.jenis })}
            >
              {t.label}
            </Button>
          ))}
        </div>
      )}
      {panel.petunjuk && <p className="text-sm text-muted-foreground">{panel.petunjuk}</p>}
      {panel.keterangan && <p className="text-sm text-muted-foreground">{panel.keterangan}</p>}
    </section>
  );
}
