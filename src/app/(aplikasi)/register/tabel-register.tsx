"use client";

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ReactTable,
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
import { KODE_STATUS } from "@/lib/alur/tipe";
import type { BerkasDenganInfo } from "@/lib/data/kueri";
import { formatTanggal, formatWaktu } from "@/lib/format";

// Fitur dan kolom di level modul agar stabil antar-render (syarat TanStack v9).
const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, text: sortFn_text },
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
  kolom.accessor("berkas.pelaksana", {
    id: "pelaksana",
    header: "Pelaksana",
    sortFn: "text",
    cell: ({ row: { original: r } }) => (
      <>
        {r.berkas.pelaksana}
        <div className="text-xs text-muted-foreground">Tim {r.berkas.tim}</div>
      </>
    ),
  }),
  kolom.accessor("berkas.kegiatan", {
    id: "kegiatan",
    header: "Kegiatan",
    sortFn: "text",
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
    sortFn: "basic",
    cell: (c) => <Kepatuhan terlambat={c.getValue()} />,
  }),
  // Diurutkan menurut urutan alur, bukan abjad label.
  kolom.accessor((r) => KODE_STATUS.indexOf(r.berkas.status), {
    id: "status",
    header: "Status",
    sortFn: "basic",
    sortDescFirst: false,
    cell: ({ row: { original: r } }) => <LencanaStatus status={r.berkas.status} />,
  }),
  kolom.accessor("info.posisi", { id: "posisi", header: "Posisi", sortFn: "text" }),
]);

const TANDA_URUT = { asc: " ▲", desc: " ▼" } as const;

export type TabelBerkas = ReactTable<typeof features, BerkasDenganInfo>;

/**
 * Tabel berkas berhalaman. `data` sudah tersaring dan urut terbaru di atas;
 * pengurutan dan halaman berlaku untuk semua berkas, bukan hanya yang tampil.
 * Halaman TIDAK kembali ke 1 saat data berubah, agar penyegaran berkala tidak
 * memindahkan halaman. Pemanggil yang mengembalikan ke halaman 1 saat
 * pencarian atau saringan berubah; urutan kolom di `TabelRegister`.
 */
export function useTabelBerkas(data: BerkasDenganInfo[]): TabelBerkas {
  return useTable({
    features,
    columns,
    data,
    getRowId: (r) => r.berkas.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
    autoResetPageIndex: false,
  });
}

/** Tabel register untuk halaman aktif. Klik baris membuka detail berkas. */
export function TabelRegister({ table }: { table: TabelBerkas }) {
  const router = useRouter();
  const baris = table.getRowModel().rows;

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((grup) => (
          <TableRow key={grup.id}>
            {grup.headers.map((header) => {
              const arah = header.column.getIsSorted();
              return (
                <TableHead
                  key={header.id}
                  aria-sort={
                    arah === "asc" ? "ascending" : arah === "desc" ? "descending" : undefined
                  }
                >
                  {header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="font-medium whitespace-nowrap hover:underline"
                      onClick={(e) => {
                        header.column.getToggleSortingHandler()?.(e);
                        table.setPageIndex(0);
                      }}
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
