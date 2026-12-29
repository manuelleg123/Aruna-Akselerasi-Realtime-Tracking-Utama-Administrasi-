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
import { PRATINJAU_AKTIF, useDataAruna, useIdentitas } from "./penyedia-data";

const AKUN_LOGIN = "";

/**
 * Pilihan pengguna dummy di bilah atas. Khusus mode pengembangan, sampai
 * Tahap 6 issue backend. Bawaannya akun yang login. Hanya mengubah tampilan:
 * server tetap memeriksa hak menu menurut akun yang login.
 */
export function PemilihPratinjau() {
  if (!PRATINJAU_AKTIF) return null;
  return <IsiPemilih />;
}

function IsiPemilih() {
  const identitas = useIdentitas();
  if (!identitas) return null;
  return <Pemilih namaLogin={identitas.pengguna.nama} />;
}

function Pemilih({ namaLogin }: { namaLogin: string }) {
  const { data, idPratinjau, pilihPengguna } = useDataAruna();

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <Eye className="hidden size-4 shrink-0 sm:block" aria-hidden />
      <span className="hidden lg:inline">Pratinjau role</span>
      <span className="sr-only lg:hidden">Pratinjau sebagai pengguna</span>
      <NativeSelect
        value={idPratinjau ?? AKUN_LOGIN}
        onChange={(e) => pilihPengguna(e.target.value || null)}
        className="w-28 sm:w-64"
      >
        <NativeSelectOption value={AKUN_LOGIN}>
          Akun login · {namaPendek(namaLogin)}
        </NativeSelectOption>
        {ROLE.map((role) => {
          const daftar = data.pengguna.filter((u) => u.role === role);
          if (daftar.length === 0) return null;
          return (
            <NativeSelectOptGroup key={role} label={`Dummy: ${LABEL_ROLE[role]}`}>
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
