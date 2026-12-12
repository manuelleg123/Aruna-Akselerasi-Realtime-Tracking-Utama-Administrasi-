"use client";

import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Kepatuhan } from "@/components/alur/kepatuhan";
import { LencanaStatus } from "@/components/alur/lencana-status";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BerkasDenganInfo } from "@/lib/data/kueri";
import { formatTanggal, formatWaktu } from "@/lib/format";

// Fitur dan kolom di level modul agar stabil antar-render (syarat TanStack v9).
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});

const kolom = createColumnHelper<typeof features, BerkasDenganInfo>();

const columns = kolom.columns([
  kolom.accessor("berkas.id", {
    id: "id",
    header: "No. berkas",
    sortFn: "alphanumeric",
    cell: (c) => (
      <Link
        href={`/berkas/${c.getValue()}`}
        className="font-medium whitespace-nowrap underline-offset-4 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {c.getValue()}
      </Link>
    ),
  }),
  kolom.display({
    id: "pelaksana",
    header: "Pelaksana",
    cell: ({ row: { original: r } }) => (
      <>
        {r.berkas.pelaksana}
        <div className="text-xs text-muted-foreground">Tim {r.berkas.tim}</div>
      </>
    ),
  }),
  kolom.display({
    id: "kegiatan",
    header: "Kegiatan",
    cell: ({ row: { original: r } }) => (
      <>
        {r.berkas.kegiatan}
        <div className="text-xs text-muted-foreground">{r.berkas.tujuan}</div>
      </>
    ),
  }),
  kolom.accessor("berkas.selesai", {
    id: "selesai",
    header: "ST berakhir",
    sortFn: "alphanumeric",
    cell: (c) => <span className="whitespace-nowrap">{formatTanggal(c.getValue())}</span>,
  }),
  kolom.accessor("info.diserahkan", {
    id: "diserahkan",
    header: "Diserahkan",
    sortFn: "alphanumeric",
    cell: (c) => <span className="whitespace-nowrap">{formatWaktu(c.getValue())}</span>,
  }),
  kolom.accessor("info.terlambat", {
    id: "kepatuhan",
    header: "Kepatuhan",
    enableSorting: false,
    cell: (c) => <Kepatuhan terlambat={c.getValue()} />,
  }),
  kolom.accessor("berkas.status", {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: (c) => <LencanaStatus status={c.getValue()} />,
  }),
  kolom.accessor("info.posisi", { id: "posisi", header: "Posisi", enableSorting: false }),
]);

const TANDA_URUT = { asc: " ▲", desc: " ▼" } as const;

/** Tabel register. Klik baris membuka detail berkas. */
export function TabelRegister({ data }: { data: BerkasDenganInfo[] }) {
  const router = useRouter();
  const table = useTable({ features, columns, data, getRowId: (r) => r.berkas.id });
  const baris = table.getRowModel().rows;

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((grup) => (
          <TableRow key={grup.id}>
            {grup.headers.map((header) => {
              const arah = header.column.getIsSorted();
              return (
                <TableHead key={header.id}>
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="font-medium hover:underline"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <table.FlexRender header={header} />
                      {arah ? TANDA_URUT[arah] : null}
                    </button>
                  ) : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {baris.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="py-8 text-center text-muted-foreground">
              Tidak ada berkas yang cocok.
            </TableCell>
          </TableRow>
        ) : (
          baris.map((row) => (
            <TableRow
              key={row.id}
              className="cursor-pointer"
              onClick={() => router.push(`/berkas/${row.id}`)}
            >
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className="align-top whitespace-normal">
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
