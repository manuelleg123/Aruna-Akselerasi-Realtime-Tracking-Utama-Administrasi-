/**
 * `npm run db:hapus:demo`: menghapus berkas demo, yaitu berkas yang nomor
 * surat tugasnya diawali "DUMMY-", beserta checklist dan riwayatnya. Lalu
 * `penomoran_berkas` disetel ulang ke nomor terakhir yang tersisa.
 *
 * Dipakai sebelum database pengembangan dipakai untuk data asli.
 */
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { AWALAN_ST_DEMO } from "./seed/demo";
import { setelPenomoran } from "./seed/penomoran";

async function main() {
  const { jumlah, terakhir } = await prisma.$transaction(async (tx) => {
    // Checklist, riwayat, dan butir kembali ikut terhapus (ON DELETE CASCADE).
    const { count } = await tx.berkas.deleteMany({
      where: { nomorSt: { startsWith: AWALAN_ST_DEMO } },
    });
    return { jumlah: count, terakhir: await setelPenomoran(tx) };
  });

  console.log(`- ${jumlah} berkas demo dihapus.`);
  const ringkas = [...terakhir].map(([tahun, n]) => `${tahun}: ${n}`).join(", ");
  console.log(`- Nomor terakhir per tahun: ${ringkas || "belum ada"}.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
