"use client";

import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LABEL_ADMIN, LABEL_MENU, LABEL_ROLE, MENU_ADMIN, MENU_TERKUNCI } from "@/lib/alur/akses";
import { MENU_DIATUR, ROLE } from "@/lib/alur/tipe";
import { useAdmin } from "./konteks-admin";

/** Menu yang boleh dibuka tiap role. Centang tersimpan langsung di server. */
export function MatriksHakAkses() {
  const { data } = useDataAruna();
  const { penggunaAktif, jalankan, sedang } = useAdmin();

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Role</TableHead>
          {MENU_DIATUR.map((m) => (
            <TableHead key={m} className="text-center">
              {LABEL_MENU[m]}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {ROLE.map((role) => (
          <TableRow key={role}>
            <TableCell>
              <span className="font-medium">{LABEL_ROLE[role]}</span>
              <div className="text-xs text-muted-foreground">
                {penggunaAktif.filter((u) => u.role === role).length} pengguna aktif
              </div>
            </TableCell>
            {MENU_DIATUR.map((menu) => {
              const terkunci = menu === MENU_TERKUNCI;
              return (
                <TableCell key={menu} className="text-center">
                  <Checkbox
                    className="mx-auto"
                    aria-label={`${LABEL_ROLE[role]}: ${LABEL_MENU[menu]}${terkunci ? " (selalu terbuka)" : ""}`}
                    checked={terkunci || data.hakAkses[role].includes(menu)}
                    disabled={terkunci || sedang !== null}
                    onCheckedChange={(v) =>
                      void jalankan({ jenis: "ubahAkses", role, menu, boleh: v === true })
                    }
                  />
                </TableCell>
              );
            })}
          </TableRow>
        ))}
        <TableRow>
          <TableCell>
            <span className="font-medium">{LABEL_ADMIN}</span>
            <div className="text-xs text-muted-foreground">Tambahan di atas menu role asal</div>
          </TableCell>
          {MENU_DIATUR.map((m) => (
            <TableCell key={m} className="text-center text-muted-foreground">
              {MENU_ADMIN.includes(m) ? "Ya" : "–"}
            </TableCell>
          ))}
        </TableRow>
      </TableBody>
    </Table>
  );
}
