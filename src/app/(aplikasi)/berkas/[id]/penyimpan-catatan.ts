/**
 * Penyimpanan catatan PPK per butir, tanpa React agar bisa diuji. Dipakai
 * `useDrafCatatanPPK`. Draf (teks yang diketik) dipegang pemanggil dan tidak
 * pernah dihapus di sini, jadi penyimpanan yang gagal tidak menghilangkan
 * teks; penyimpanan berikutnya mengirim ulang teks yang sama.
 */
import { BUTIR_PEMERIKSAAN } from "@/lib/alur/checklist";
import type { KodePemeriksaan } from "@/lib/alur/tipe";

export type HasilKirim = { ok: true } | { ok: false; pesan: string };

export type HasilSimpanSemua =
  | { ok: true }
  | { ok: false; pesan: string; gagal: { kode: KodePemeriksaan; pesan: string }[] };

/** Mengirim satu catatan ke server (server action isiPemeriksaan). */
export type KirimCatatan = (kode: KodePemeriksaan, teks: string) => Promise<HasilKirim>;

const PESAN_JARINGAN = "Gagal menghubungi server.";

function labelButir(kode: KodePemeriksaan): string {
  return BUTIR_PEMERIKSAAN.find((b) => b.kode === kode)?.label ?? kode;
}

/** Pesan untuk pengguna bila ada catatan yang gagal disimpan. */
export function pesanGagalSimpan(gagal: { kode: KodePemeriksaan; pesan: string }[]): string {
  const butir = gagal.map((g) => `"${labelButir(g.kode)}"`).join(", ");
  const sebab = [...new Set(gagal.map((g) => g.pesan))].join(" ");
  return (
    `Catatan PPK untuk ${butir} belum tersimpan: ${sebab} ` +
    "Teks yang Anda ketik tetap ada. Perbaiki atau coba lagi, lalu tekan tombolnya kembali."
  );
}

export class PenyimpanCatatanPPK {
  /** Penyimpanan terakhir per butir yang masih berjalan. */
  private readonly berjalan = new Map<KodePemeriksaan, Promise<HasilKirim>>();
  /** Teks terakhir yang dikirim (atau sudah tersimpan) per butir. */
  private readonly terkirim = new Map<KodePemeriksaan, string>();

  constructor(private readonly kirim: KirimCatatan) {}

  /**
   * Menyimpan teks satu butir bila berbeda dari yang terakhir dikirim atau
   * tersimpan di server. Bila teks yang sama sedang dikirim, mengembalikan
   * penyimpanan yang sedang berjalan itu.
   */
  simpan(kode: KodePemeriksaan, teks: string | undefined, tersimpan: string): Promise<HasilKirim> {
    const sedang = this.berjalan.get(kode);
    if (teks === undefined || teks === (this.terkirim.get(kode) ?? tersimpan)) {
      return sedang ?? Promise.resolve({ ok: true });
    }
    this.terkirim.set(kode, teks);
    const janji: Promise<HasilKirim> = this.kirim(kode, teks)
      .catch((): HasilKirim => ({ ok: false, pesan: PESAN_JARINGAN }))
      .then((hasil) => {
        // Gagal: lupakan agar teks yang sama dikirim ulang pada penyimpanan berikutnya.
        if (!hasil.ok && this.terkirim.get(kode) === teks) this.terkirim.delete(kode);
        if (this.berjalan.get(kode) === janji) this.berjalan.delete(kode);
        return hasil;
      });
    this.berjalan.set(kode, janji);
    return janji;
  }

  /**
   * Menyimpan semua draf dan menunggu semua penyimpanan selesai, termasuk yang
   * sudah berjalan sebelumnya (misalnya dari jeda mengetik atau saat isian
   * ditinggalkan). Hasilnya gagal bila ada satu saja yang gagal.
   */
  async simpanSemua(
    draf: Partial<Record<KodePemeriksaan, string>>,
    tersimpan: (kode: KodePemeriksaan) => string,
  ): Promise<HasilSimpanSemua> {
    const kode = [...new Set([...(Object.keys(draf) as KodePemeriksaan[]), ...this.berjalan.keys()])];
    const hasil = await Promise.all(
      kode.map(async (k) => ({ kode: k, hasil: await this.simpan(k, draf[k], tersimpan(k)) })),
    );
    const gagal = hasil.flatMap(({ kode: k, hasil: h }) => (h.ok ? [] : [{ kode: k, pesan: h.pesan }]));
    return gagal.length === 0 ? { ok: true } : { ok: false, pesan: pesanGagalSimpan(gagal), gagal };
  }
}

/**
 * Menjalankan `aksi` (misalnya tombol perpindahan status) hanya bila semua
 * catatan PPK berhasil disimpan. Bila ada yang gagal, aksi tidak dijalankan dan
 * hasil gagalnya dikembalikan.
 */
export async function setelahCatatanTersimpan<T>(
  simpanSemua: (() => Promise<HasilSimpanSemua>) | undefined,
  aksi: () => Promise<T>,
): Promise<{ tersimpan: true; hasil: T } | { tersimpan: false; pesan: string }> {
  const simpan = simpanSemua ? await simpanSemua() : { ok: true as const };
  if (!simpan.ok) return { tersimpan: false, pesan: simpan.pesan };
  return { tersimpan: true, hasil: await aksi() };
}
