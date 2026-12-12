import "server-only";
import {
  addDays,
  differenceInCalendarDays,
  format,
  isValid,
  parse,
  parseISO,
  startOfWeek,
  subDays,
} from "date-fns";
import { id as localeId } from "date-fns/locale";
import type { Metrik } from "@/components/blok/kartu-metrik";
import type { BagianDonat } from "@/components/blok/setengah-donat";
import { formatAngka } from "@/lib/format";
import { selisihHariKerja } from "@/lib/hari-kerja";
import { prisma } from "@/lib/prisma";

/*
 * Data dashboard SEMENTARA. Kegiatan dibaca dari tabel dummy `contoh`; status
 * dan ketepatan waktu SPJ masih angka statis. Semuanya diganti query data SPJ
 * setelah skema ARUNA final siap.
 */

const FORMAT = "yyyy-MM-dd";
const PANJANG_BAWAAN = 28; // hari, termasuk hari ini

export type Rentang = { dari: string; sampai: string };

/** Tanggal hari ini di zona WIT, format yyyy-MM-dd. */
function hariIniWit(): string {
  // Locale en-CA menghasilkan format yyyy-MM-dd.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jayapura" }).format(new Date());
}

function bacaTanggal(nilai: string | string[] | undefined): Date | null {
  if (typeof nilai !== "string") return null;
  const tanggal = parse(nilai, FORMAT, new Date());
  return isValid(tanggal) && format(tanggal, FORMAT) === nilai ? tanggal : null;
}

/**
 * Rentang dari `?dari=…&sampai=…`. Nilai yang tidak valid, terbalik, atau
 * melewati hari ini diganti rentang bawaan: 4 minggu terakhir.
 */
export function bacaRentang(params: Record<string, string | string[] | undefined>): Rentang {
  const hariIni = parseISO(hariIniWit());
  const dari = bacaTanggal(params.dari);
  const sampai = bacaTanggal(params.sampai);
  if (dari && sampai && dari <= sampai && sampai <= hariIni) {
    return { dari: format(dari, FORMAT), sampai: format(sampai, FORMAT) };
  }
  return {
    dari: format(subDays(hariIni, PANJANG_BAWAAN - 1), FORMAT),
    sampai: format(hariIni, FORMAT),
  };
}

/** Kolom DATE disimpan sebagai UTC tengah malam. */
const keDate = (tanggal: string) => new Date(`${tanggal}T00:00:00Z`);

function ambilKegiatan(dari: string, sampai: string) {
  return prisma.contoh.findMany({
    where: { tanggal: { gte: keDate(dari), lte: keDate(sampai) } },
    orderBy: { tanggal: "desc" },
  });
}

/** Perubahan relatif; null bila periode pembanding kosong. */
function perubahan(sekarang: number, sebelumnya: number): number | null {
  return sebelumnya === 0 ? null : (sekarang - sebelumnya) / sebelumnya;
}

/** Hari kerja dalam [dari, sampai], keduanya dihitung. */
function hariKerjaDalam(dari: string, sampai: string): number {
  return selisihHariKerja(subDays(parseISO(dari), 1), parseISO(sampai));
}

export async function ambilDataDashboard(rentang: Rentang) {
  const panjang = differenceInCalendarDays(parseISO(rentang.sampai), parseISO(rentang.dari)) + 1;
  const sebelumnya: Rentang = {
    dari: format(subDays(parseISO(rentang.dari), panjang), FORMAT),
    sampai: format(subDays(parseISO(rentang.dari), 1), FORMAT),
  };

  const [kegiatan, kegiatanSebelumnya, totalTercatat] = await Promise.all([
    ambilKegiatan(rentang.dari, rentang.sampai),
    ambilKegiatan(sebelumnya.dari, sebelumnya.sampai),
    prisma.contoh.count(),
  ]);

  const hariKerja = hariKerjaDalam(rentang.dari, rentang.sampai);
  const hariKerjaSebelumnya = hariKerjaDalam(sebelumnya.dari, sebelumnya.sampai);
  const perHariKerja = hariKerja ? kegiatan.length / hariKerja : 0;
  const perHariKerjaSebelumnya = hariKerjaSebelumnya
    ? kegiatanSebelumnya.length / hariKerjaSebelumnya
    : 0;

  const metrik: Metrik[] = [
    {
      judul: "Kegiatan dalam periode",
      nilai: formatAngka(kegiatan.length),
      perubahan: perubahan(kegiatan.length, kegiatanSebelumnya.length),
      keterangan: "Dibanding periode sebelumnya",
    },
    {
      judul: "Kegiatan per hari kerja",
      nilai: perHariKerja.toLocaleString("id-ID", { maximumFractionDigits: 2 }),
      perubahan: perubahan(perHariKerja, perHariKerjaSebelumnya),
      keterangan: "Dibanding periode sebelumnya",
    },
    {
      judul: "Hari kerja",
      nilai: `${formatAngka(hariKerja)} hari`,
      perubahan: null,
      keterangan: `Dari ${formatAngka(panjang)} hari kalender`,
    },
    {
      judul: "Total kegiatan tercatat",
      nilai: formatAngka(totalTercatat),
      perubahan: null,
      keterangan: "Semua periode",
    },
  ];

  // Kegiatan per minggu (Senin sampai Minggu). Minggu kosong tetap tampil.
  const perMinggu = new Map<string, number>();
  for (
    let minggu = startOfWeek(parseISO(rentang.dari), { weekStartsOn: 1 });
    minggu <= parseISO(rentang.sampai);
    minggu = addDays(minggu, 7)
  ) {
    perMinggu.set(format(minggu, FORMAT), 0);
  }
  for (const k of kegiatan) {
    const minggu = format(
      startOfWeek(parseISO(k.tanggal.toISOString().slice(0, 10)), { weekStartsOn: 1 }),
      FORMAT,
    );
    perMinggu.set(minggu, (perMinggu.get(minggu) ?? 0) + 1);
  }
  const grafikMingguan = [...perMinggu.entries()].map(([awal, jumlah]) => ({
    minggu: format(parseISO(awal), "d MMM", { locale: localeId }),
    kegiatan: jumlah,
  }));
  const tersibuk = grafikMingguan.reduce<(typeof grafikMingguan)[number] | null>(
    (maks, m) => (!maks || m.kegiatan > maks.kegiatan ? m : maks),
    null,
  );

  const terbaru = kegiatan.slice(0, 5).map((k) => ({
    id: k.id,
    nama: k.nama,
    tanggal: format(parseISO(k.tanggal.toISOString().slice(0, 10)), "EEEE, d MMM yyyy", {
      locale: localeId,
    }),
  }));

  return {
    metrik,
    grafikMingguan,
    rataRataMingguan: grafikMingguan.length ? kegiatan.length / grafikMingguan.length : 0,
    mingguTersibuk: tersibuk && tersibuk.kegiatan > 0 ? tersibuk : null,
    terbaru,
  };
}

/** Status SPJ dummy untuk blok setengah donat. */
export const STATUS_SPJ_CONTOH: BagianDonat[] = [
  { label: "Diserahkan", nilai: 18, warna: "var(--chart-2)" },
  { label: "Diperiksa PPK", nilai: 12, warna: "var(--chart-1)" },
  { label: "Dikembalikan", nilai: 4, warna: "var(--chart-5)" },
  { label: "Selesai", nilai: 26, warna: "var(--chart-3)" },
];

/** Ketepatan waktu pemeriksaan dummy untuk blok batang progres. */
export const KETEPATAN_CONTOH = {
  jumlahBerkas: 60,
  tepatWaktu: 0.72,
  terlambat: 0.18,
  dikembalikan: 0.1,
};
