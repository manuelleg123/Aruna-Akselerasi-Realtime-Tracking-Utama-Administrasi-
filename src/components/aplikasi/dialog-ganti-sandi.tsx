"use client";

import { XIcon } from "lucide-react";
import { useState } from "react";
import { FormGantiSandi } from "@/app/ganti-sandi/form-ganti-sandi";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Ganti kata sandi sukarela dari menu profil, di atas halaman yang sedang
 * dibuka. Memakai form yang sama dengan /ganti-sandi. Tidak tertutup saat
 * area di luar modal ditekan (agar isian tidak hilang karena salah tekan),
 * dan tidak bisa ditutup selama menyimpan. Isinya dipasang ulang setiap kali
 * dibuka, jadi isian selalu kosong.
 *
 * `tujuan` = halaman tempat modal dibuka, supaya setelah masuk lagi dengan
 * kata sandi baru pengguna kembali ke sana.
 */
export function DialogGantiSandi({
  open,
  onOpenChange,
  tujuan,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tujuan: string;
  finalFocus?: React.RefObject<HTMLElement | null>;
}) {
  const [menyimpan, setMenyimpan] = useState(false);
  const ubah = (buka: boolean) => {
    if (!buka && menyimpan) return;
    if (!buka) setMenyimpan(false);
    onOpenChange(buka);
  };

  return (
    <Dialog open={open} onOpenChange={ubah} disablePointerDismissal>
      <DialogContent
        showCloseButton={false}
        initialFocus={() => document.getElementById("sandiLama")}
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:max-w-md"
      >
        <DialogHeader className="pr-8">
          <DialogTitle className="text-lg">Ganti kata sandi</DialogTitle>
          <DialogDescription>
            Setelah disimpan, Anda akan diminta masuk lagi dengan kata sandi baru.
          </DialogDescription>
        </DialogHeader>
        <FormGantiSandi tujuan={tujuan} onBatal={() => ubah(false)} onMenyimpan={setMenyimpan} />
        <DialogClose
          disabled={menyimpan}
          render={<Button variant="ghost" size="icon-sm" className="absolute top-3 right-3" />}
        >
          <XIcon />
          <span className="sr-only">Tutup</span>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
