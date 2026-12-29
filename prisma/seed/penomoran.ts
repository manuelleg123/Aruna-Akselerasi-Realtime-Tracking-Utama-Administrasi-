import type { Prisma } from "@/generated/prisma/client";
import { nomorTerakhirPerTahun } from "@/lib/nomor-berkas";

/**
 * Menyetel `penomoran_berkas` ke nomor urut terakhir yang ada di tabel berkas,
 * per tahun. Tahun yang tidak punya berkas lagi disetel ke 0, sehingga berkas
 * berikutnya mendapat nomor 001.
 */
export async function setelPenomoran(tx: Prisma.TransactionClient) {
  const terakhir = nomorTerakhirPerTahun(
    (await tx.berkas.findMany({ select: { nomor: true } })).map((b) => b.nomor),
  );
  for (const { tahun } of await tx.penomoranBerkas.findMany()) {
    if (!terakhir.has(tahun)) terakhir.set(tahun, 0);
  }
  for (const [tahun, nomorTerakhir] of terakhir) {
    await tx.penomoranBerkas.upsert({
      where: { tahun },
      update: { nomorTerakhir },
      create: { tahun, nomorTerakhir },
    });
  }
  return terakhir;
}
