/** Baris tabel dummy yang sudah aman dikirim ke komponen klien. */
export type BarisContoh = {
  id: number;
  nama: string;
  /** Format "yyyy-MM-dd". */
  tanggal: string;
  /** Waktu dicatat, sudah diformat di server (WIT). */
  dicatat: string;
};
