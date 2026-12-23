"use client";

import { Eye } from "lucide-react";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { LABEL_ADMIN, LABEL_ROLE } from "@/lib/alur/akses";
import { namaPendek } from "@/lib/alur/status";
import { ROLE } from "@/lib/alur/tipe";
import { PRATINJAU_AKTIF, useDataAruna } from "./penyedia-data";

/** Pilihan pengguna dummy di bilah atas. Khusus pengembangan. */
export function PemilihPratinjau() {
  const { data, pengguna, pilihPengguna } = useDataAruna();
  if (!PRATINJAU_AKTIF) return null;

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Eye className="hidden size-4 shrink-0 sm:block" aria-hidden />
      <span className="hidden lg:inline">Pratinjau role</span>
      <span className="sr-only lg:hidden">Pratinjau sebagai pengguna</span>
      <NativeSelect
        value={pengguna.id}
        onChange={(e) => pilihPengguna(e.target.value)}
        className="w-28 sm:w-64"
      >
        {ROLE.map((role) => {
          const daftar = data.pengguna.filter((u) => u.role === role);
          if (daftar.length === 0) return null;
          return (
            <NativeSelectOptGroup key={role} label={LABEL_ROLE[role]}>
              {daftar.map((u) => (
                <NativeSelectOption key={u.id} value={u.id}>
                  {namaPendek(u.nama)} · {u.jabatan}
                  {u.admin && ` · ${LABEL_ADMIN}`}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          );
        })}
      </NativeSelect>
    </label>
  );
}
