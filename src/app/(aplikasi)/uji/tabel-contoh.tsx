"use client";

import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BarisContoh } from "./tipe";

// Fitur dan kolom di level modul agar stabil antar-render (syarat TanStack v9).
const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
  filterFns: { includesString: filterFn_includesString },
});

const kolom = createColumnHelper<typeof features, BarisContoh>();

const columns = kolom.columns([
  kolom.accessor("id", { header: "ID" }),
  kolom.accessor("nama", { header: "Nama" }),
  kolom.accessor("tanggal", {
    header: "Tanggal",
    // "yyyy-MM-dd" urut dengan benar secara alfanumerik.
    sortFn: "alphanumeric",
    cell: (info) => format(parseISO(info.getValue()), "d MMM yyyy", { locale: localeId }),
  }),
  kolom.accessor("dicatat", { header: "Dicatat", enableSorting: false }),
]);

const TANDA_URUT = { asc: " ▲", desc: " ▼" } as const;

export function TabelContoh({ data }: { data: BarisContoh[] }) {
  const table = useTable({
    features,
    columns,
    data,
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) => column.id === "nama" || column.id === "tanggal",
  });

  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="Cari nama atau tanggal..."
        value={(table.state.globalFilter as string | undefined) ?? ""}
        onChange={(e) => table.setGlobalFilter(e.target.value)}
        className="max-w-xs"
        aria-label="Cari data"
      />
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((grup) => (
            <TableRow key={grup.id}>
              {grup.headers.map((header) => {
                const arah = header.column.getIsSorted();
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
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
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center text-muted-foreground">
                Tidak ada data.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
