"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { HasilAksiBerkas } from "@/lib/data/aksi-server";
import type { AksiBerkas } from "@/lib/validasi/aksi-berkas";

/**
 * Catatan pengendalian, untuk Kasubbag Umum dan Kepala BPS (keputusan desain
 * nomor 11). Status berkas tidak berubah.
 */
export function CatatanPengendalian({
  idBerkas,
  jalankan,
  sedang,
}: {
  idBerkas: string;
  jalankan: (aksi: AksiBerkas, opsi?: { kunci?: string }) => Promise<HasilAksiBerkas>;
  sedang: boolean;
}) {
  const [teks, setTeks] = useState("");

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const hasil = await jalankan({ jenis: "catatan", id: idBerkas, teks }, { kunci: "catatan" });
        if (hasil.ok) setTeks("");
      }}
    >
      <Textarea
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        rows={3}
        aria-label="Catatan pengendalian"
        placeholder="Arahan atau tindak lanjut untuk berkas ini"
      />
      <Button type="submit" variant="secondary" className="self-start" disabled={sedang || !teks.trim()}>
        {sedang ? "Menyimpan..." : "Simpan catatan"}
      </Button>
    </form>
  );
}
