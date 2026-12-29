import { z } from "zod";

/** Jenis data referensi yang dikelola di /referensi. `tujuan` = Distrik Tujuan. */
export const JENIS_REFERENSI = ["kegiatan", "tujuan"] as const;
export type JenisReferensi = (typeof JENIS_REFERENSI)[number];

/** Sama dengan panjang kolom `nama` (VarChar 191) di tabel kegiatan dan tujuan. */
export const PANJANG_NAMA_REFERENSI = 191;

const id = z.string().regex(/^\d+$/, "Data tidak dikenal.");
const jenis = z.enum(JENIS_REFERENSI);
// Panjang dan isi nama diperiksa `tolakAksiReferensi` setelah dirapikan,
// agar pesannya sama di peramban dan server. Batas ini hanya penjaga ukuran.
const nama = z.string().max(1000, "Nama terlalu panjang.");

/** Aksi Data Referensi dari peramban. Pelaku selalu akun login, dibaca di server. */
export const skemaAksiReferensi = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("tambah"), jenis, nama }),
  z.object({ aksi: z.literal("gantiNama"), jenis, id, nama }),
  z.object({ aksi: z.literal("nonaktifkan"), jenis, id }),
  z.object({ aksi: z.literal("aktifkan"), jenis, id }),
]);
export type AksiReferensi = z.infer<typeof skemaAksiReferensi>;
