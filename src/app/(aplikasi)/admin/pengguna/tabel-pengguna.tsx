"use client";

import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LABEL_ADMIN, LABEL_ROLE } from "@/lib/alur/akses";
import { ROLE, TIM, type Pengguna, type Role, type Tim } from "@/lib/alur/tipe";

const features = tableFeatures({});
const kolom = createColumnHelper<typeof features, Pengguna>();

function SelTim({ u }: { u: Pengguna }) {
  const { data, kirim } = useDataAruna();
  const tim = u.tim ?? data.pegawai.find((p) => p.nama === u.nama)?.tim ?? "";
  return (
    <NativeSelect
      size="sm"
      value={tim}
      aria-label={`Tim ${u.nama}`}
      onChange={(e) => kirim({ jenis: "ubahTim", id: u.id, tim: e.target.value as Tim | "" })}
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
  const { pengguna, kirim } = useDataAruna();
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
      onChange={(e) => kirim({ jenis: "ubahRole", id: u.id, role: e.target.value as Role })}
    >
      {ROLE.map((r) => (
        <NativeSelectOption key={r} value={r}>
          {LABEL_ROLE[r]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

const columns = kolom.columns([
  kolom.display({
    id: "nama",
    header: "Nama",
    cell: ({ row: { original: u } }) => (
      <>
        <span className="font-medium">{u.nama}</span>
        {u.ppk && <div className="text-xs text-muted-foreground">Ditunjuk sebagai PPK</div>}
        {u.bendahara && (
          <div className="text-xs text-muted-foreground">Ditunjuk sebagai Bendahara</div>
        )}
        {u.admin && (
          <div className="text-xs text-muted-foreground">Ditunjuk sebagai {LABEL_ADMIN}</div>
        )}
      </>
    ),
  }),
  kolom.accessor("jabatan", { header: "Jabatan" }),
  kolom.display({ id: "tim", header: "Tim", cell: ({ row }) => <SelTim u={row.original} /> }),
  kolom.display({ id: "role", header: "Role", cell: ({ row }) => <SelRole u={row.original} /> }),
]);

/** Daftar pengguna. Tim dan role diubah langsung dari tabel. */
export function TabelPengguna() {
  const { data } = useDataAruna();
  const table = useTable({ features, columns, data: data.pengguna, getRowId: (u) => u.id });

  return (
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
  );
}
