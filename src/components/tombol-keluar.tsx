"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { keluarDanMuatUlang, PESAN_GAGAL_KELUAR } from "@/lib/keluar";

/**
 * Tombol keluar untuk halaman akun di luar app shell (/ganti-sandi,
 * /akun-ditolak). Pindah ke /login dengan muat ulang penuh, jadi tampilan
 * pengguna sebelumnya tidak tersisa. Bila logout gagal, halaman tidak
 * berpindah dan pesannya tampil di bawah tombol: halaman ini di luar layout
 * aplikasi, jadi tidak ada Toaster.
 */
export function TombolKeluar({ variant = "outline" }: { variant?: "outline" | "default" }) {
  // Tetap `true` sampai halaman berpindah; kembali `false` bila logout gagal.
  const [sedangKeluar, setSedangKeluar] = useState(false);
  const [gagal, setGagal] = useState(false);

  const keluar = async () => {
    setSedangKeluar(true);
    setGagal(false);
    if (!(await keluarDanMuatUlang())) {
      setGagal(true);
      setSedangKeluar(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant={variant} disabled={sedangKeluar} onClick={keluar}>
        <LogOut />
        {sedangKeluar ? "Keluar..." : "Keluar"}
      </Button>
      {gagal && (
        <p role="alert" className="text-sm text-destructive">
          {PESAN_GAGAL_KELUAR}
        </p>
      )}
    </div>
  );
}
