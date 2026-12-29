"use client";

import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { KeyRound, UserCheck, UserX } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { JABATAN, LABEL_ADMIN, LABEL_JABATAN, LABEL_ROLE } from "@/lib/alur/akses";
import { ROLE, TIM, type Pengguna, type Role, type Tim } from "@/lib/alur/tipe";
import { useAdmin } from "./konteks-admin";

const features = tableFeatures({});
const kolom = createColumnHelper<typeof features, Pengguna>();

function SelTim({ u }: { u: Pengguna }) {
  const { akun, jalankan, sedang } = useAdmin();
  const aktif = akun.get(u.id)?.aktif ?? false;
  return (
    <NativeSelect
      size="sm"
      value={u.tim ?? ""}
      aria-label={`Tim ${u.nama}`}
      disabled={!aktif || sedang !== null}
      onChange={(e) =>
        void jalankan({ jenis: "ubahTim", id: u.id, tim: e.target.value as Tim | "" })
      }
    >
      <NativeSelectOption value="">Tidak ada</NativeSelectOption>
      {TIM.map((t) => (
        <NativeSelectOption key={t} value={t}>
          {t}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

function SelRole({ u }: { u: Pengguna }) {
  const { pengguna } = useDataAruna();
  const { akun, jalankan, sedang } = useAdmin();
  if (u.id === pengguna.id) {
    return (
      <>
        {LABEL_ROLE[u.role]}
        <div className="text-xs text-muted-foreground">Akun yang sedang dipakai</div>
      </>
    );
  }
  return (
    <NativeSelect
      size="sm"
      value={u.role}
      aria-label={`Role ${u.nama}`}
      disabled={!akun.get(u.id)?.aktif || sedang !== null}
      onChange={(e) => void jalankan({ jenis: "ubahRole", id: u.id, role: e.target.value as Role })}
    >
      {ROLE.map((r) => (
        <NativeSelectOption key={r} value={r}>
          {LABEL_ROLE[r]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

type Usulan = { jenis: "resetSandi" | "nonaktifkan" | "aktifkan"; u: Pengguna };

const KONFIRMASI: Record<Usulan["jenis"], { judul: string; isi: (nama: string) => string; tombol: string }> = {
  resetSandi: {
    judul: "Reset kata sandi?",
    isi: (nama) =>
      `Kata sandi ${nama} diganti dengan kata sandi acak yang ditampilkan sekali. Semua sesinya diakhiri dan ia wajib mengganti kata sandi saat masuk.`,
    tombol: "Reset",
  },
  nonaktifkan: {
    judul: "Nonaktifkan pengguna?",
    isi: (nama) =>
      `${nama} tidak bisa masuk lagi dan semua sesinya diakhiri. Data dan berkasnya tetap ada, dan akunnya bisa diaktifkan lagi.`,
    tombol: "Nonaktifkan",
  },
  aktifkan: {
    judul: "Aktifkan lagi?",
    isi: (nama) => `${nama} bisa masuk lagi dengan kata sandinya yang lama.`,
    tombol: "Aktifkan",
  },
};

function AksiAkun({ u, onUsul }: { u: Pengguna; onUsul: (usulan: Usulan) => void }) {
  const { pengguna } = useDataAruna();
  const { akun, sedang } = useAdmin();
  const aktif = akun.get(u.id)?.aktif ?? false;
  const diriSendiri = u.id === pengguna.id;
  const kunci = (jenis: Usulan["jenis"]) => `${jenis}-${u.id}`;
  const label = (jenis: Usulan["jenis"], teks: string) =>
    sedang === kunci(jenis) ? "Memproses..." : teks;

  if (!aktif) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={sedang !== null}
        onClick={() => onUsul({ jenis: "aktifkan", u })}
      >
        <UserCheck />
        {label("aktifkan", "Aktifkan")}
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={diriSendiri || sedang !== null}
        title={diriSendiri ? "Untuk akun Anda sendiri, pakai Ganti kata sandi di menu profil" : undefined}
        onClick={() => onUsul({ jenis: "resetSandi", u })}
      >
        <KeyRound />
        {label("resetSandi", "Reset kata sandi")}
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={diriSendiri || sedang !== null}
        title={diriSendiri ? "Anda tidak bisa menonaktifkan akun Anda sendiri" : undefined}
        onClick={() => onUsul({ jenis: "nonaktifkan", u })}
      >
        <UserX />
        {label("nonaktifkan", "Nonaktifkan")}
      </Button>
    </div>
  );
}

function SelNama({ u }: { u: Pengguna }) {
  const { akun } = useAdmin();
  const info = akun.get(u.id);
  return (
    <>
      <span className="font-medium">{u.nama}</span>
      {info && <div className="text-xs text-muted-foreground">@{info.username}</div>}
      <div className="mt-1 flex flex-wrap gap-1">
        {info && !info.aktif && <Badge variant="destructive">Nonaktif</Badge>}
        {info?.aktif && info.wajibGantiSandi && (
          <Badge variant="secondary">Belum mengganti kata sandi awal</Badge>
        )}
      </div>
      {JABATAN.filter((j) => u[j]).map((j) => (
        <div key={j} className="text-xs text-muted-foreground">
          Ditunjuk sebagai {LABEL_JABATAN[j]}
        </div>
      ))}
      {u.admin && <div className="text-xs text-muted-foreground">Ditunjuk sebagai {LABEL_ADMIN}</div>}
    </>
  );
}

/**
 * Daftar pengguna, termasuk yang nonaktif. Tim dan role diubah langsung dari
 * tabel; reset kata sandi, nonaktifkan, dan aktifkan lagi meminta konfirmasi.
 */
export function TabelPengguna() {
  const { data } = useDataAruna();
  const { jalankan } = useAdmin();
  const [usulan, setUsulan] = useState<Usulan | null>(null);

  const columns = kolom.columns([
    kolom.display({ id: "nama", header: "Nama", cell: ({ row }) => <SelNama u={row.original} /> }),
    kolom.accessor("jabatan", { header: "Jabatan" }),
    kolom.display({ id: "tim", header: "Tim", cell: ({ row }) => <SelTim u={row.original} /> }),
    kolom.display({ id: "role", header: "Role", cell: ({ row }) => <SelRole u={row.original} /> }),
    kolom.display({
      id: "akun",
      header: "Akun",
      cell: ({ row }) => <AksiAkun u={row.original} onUsul={setUsulan} />,
    }),
  ]);
  const table = useTable({ features, columns, data: data.pengguna, getRowId: (u) => u.id });
  const konfirmasi = usulan && KONFIRMASI[usulan.jenis];

  return (
    <>
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((grup) => (
            <TableRow key={grup.id}>
              {grup.headers.map((h) => (
                <TableHead key={h.id}>
                  <table.FlexRender header={h} />
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className="align-top whitespace-normal">
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={usulan !== null} onOpenChange={(buka) => !buka && setUsulan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{konfirmasi?.judul}</AlertDialogTitle>
            <AlertDialogDescription>{usulan && konfirmasi?.isi(usulan.u.nama)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (usulan) {
                  void jalankan(
                    { jenis: usulan.jenis, id: usulan.u.id },
                    `${usulan.jenis}-${usulan.u.id}`,
                  );
                }
                setUsulan(null);
              }}
            >
              {konfirmasi?.tombol}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
