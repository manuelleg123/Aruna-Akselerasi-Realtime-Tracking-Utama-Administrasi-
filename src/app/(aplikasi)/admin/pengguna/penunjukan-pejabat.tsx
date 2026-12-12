"use client";

import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type Jabatan = "ppk" | "bendahara";
const LABEL: Record<Jabatan, string> = { ppk: "PPK", bendahara: "Bendahara" };

/**
 * Penunjukan PPK dan Bendahara dari pengguna pengelola keuangan. Mengganti
 * pejabat yang sudah ada meminta konfirmasi yang menyebut nama keduanya.
 */
export function PenunjukanPejabat() {
  const { data, kirim } = useDataAruna();
  const [usulan, setUsulan] = useState<{ jabatan: Jabatan; id: string | null } | null>(null);
  const pengelola = data.pengguna.filter((u) => u.role === "pengelola");
  const pejabat = (j: Jabatan) => data.pengguna.find((u) => u[j]);

  const pilih = (jabatan: Jabatan, id: string | null) => {
    const lama = pejabat(jabatan);
    if (lama && lama.id !== id) setUsulan({ jabatan, id });
    else if (!lama) kirim({ jenis: "tunjuk", jabatan, id });
  };

  const lama = usulan && pejabat(usulan.jabatan);
  const baru = usulan?.id ? data.pengguna.find((u) => u.id === usulan.id) : undefined;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["ppk", "bendahara"] as const).map((j) => (
          <Field key={j}>
            <FieldLabel htmlFor={`tunjuk-${j}`}>{LABEL[j]}</FieldLabel>
            <NativeSelect
              id={`tunjuk-${j}`}
              value={pejabat(j)?.id ?? ""}
              onChange={(e) => pilih(j, e.target.value || null)}
              className="w-full"
            >
              <NativeSelectOption value="">Belum ditunjuk</NativeSelectOption>
              {pengelola.map((u) => (
                <NativeSelectOption key={u.id} value={u.id}>
                  {u.nama}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        ))}
      </div>
      {(!pejabat("ppk") || !pejabat("bendahara")) && (
        <p className="text-sm font-medium text-destructive">
          Ada jabatan yang belum ditunjuk. Pemeriksaan PPK atau penyelesaian SPJ tidak bisa
          dilakukan sampai pejabatnya ditunjuk.
        </p>
      )}

      <AlertDialog open={usulan !== null} onOpenChange={(buka) => !buka && setUsulan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {baru ? `Ganti ${LABEL[usulan!.jabatan]}?` : `Kosongkan ${usulan && LABEL[usulan.jabatan]}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {baru
                ? `${baru.nama} akan ditunjuk sebagai ${LABEL[usulan!.jabatan]}. Penunjukan ${lama?.nama} sebagai ${LABEL[usulan!.jabatan]} dilepas.`
                : `Penunjukan ${lama?.nama} sebagai ${usulan && LABEL[usulan.jabatan]} dilepas dan jabatan ini menjadi kosong.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (usulan) kirim({ jenis: "tunjuk", jabatan: usulan.jabatan, id: usulan.id });
                setUsulan(null);
              }}
            >
              {baru ? "Ganti" : "Kosongkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
