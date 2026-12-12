"use client";

import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/** Catatan pengendalian, hanya untuk Kasubbag Umum. Status berkas tidak berubah. */
export function CatatanPengendalian({ idBerkas }: { idBerkas: string }) {
  const { kirim } = useDataAruna();
  const [teks, setTeks] = useState("");

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (kirim({ jenis: "catatan", id: idBerkas, teks }).ok) setTeks("");
      }}
    >
      <Textarea
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        rows={3}
        aria-label="Catatan pengendalian"
        placeholder="Arahan atau tindak lanjut untuk berkas ini"
      />
      <Button type="submit" variant="secondary" className="self-start">
        Simpan catatan
      </Button>
    </form>
  );
}
