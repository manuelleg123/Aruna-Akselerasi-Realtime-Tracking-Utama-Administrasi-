"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { nomorHalaman, teksRentang } from "@/lib/halaman";
import type { TabelBerkas } from "./tabel-register";

/**
 * Keterangan rentang dan tombol halaman di bawah tabel. Di desktop ada nomor
 * halaman (disingkat bila banyak); di ponsel cukup Sebelumnya dan Berikutnya
 * dengan teks "Halaman 2 dari 5".
 */
export function PenomoranHalaman({ table }: { table: TabelBerkas }) {
  const { pageIndex, pageSize } = table.state.pagination;
  const jumlah = table.getRowCount();
  const total = table.getPageCount();
  const aktif = pageIndex + 1;

  const sebelumnya = (
    <Button
      variant="outline"
      size="sm"
      disabled={!table.getCanPreviousPage()}
      onClick={() => table.previousPage()}
    >
      <ChevronLeft />
      Sebelumnya
    </Button>
  );
  const berikutnya = (
    <Button
      variant="outline"
      size="sm"
      disabled={!table.getCanNextPage()}
      onClick={() => table.nextPage()}
    >
      Berikutnya
      <ChevronRight />
    </Button>
  );

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {teksRentang(aktif, pageSize, jumlah)}
      </p>
      {total > 1 && (
        <nav aria-label="Halaman daftar berkas">
          <div className="flex items-center justify-between gap-2 md:hidden">
            {sebelumnya}
            <span className="text-sm text-muted-foreground">
              Halaman {aktif} dari {total}
            </span>
            {berikutnya}
          </div>
          <ul className="hidden items-center gap-1 md:flex">
            <li>{sebelumnya}</li>
            {nomorHalaman(aktif, total).map((n, i) =>
              n === "…" ? (
                <li key={`elipsis-${i}`} className="px-1 text-sm text-muted-foreground" aria-hidden>
                  …
                </li>
              ) : (
                <li key={n}>
                  <Button
                    variant={n === aktif ? "default" : "ghost"}
                    size="sm"
                    className="min-w-8 tabular-nums"
                    aria-current={n === aktif ? "page" : undefined}
                    aria-label={`Halaman ${n}`}
                    onClick={() => table.setPageIndex(n - 1)}
                  >
                    {n}
                  </Button>
                </li>
              ),
            )}
            <li>{berikutnya}</li>
          </ul>
        </nav>
      )}
    </div>
  );
}
