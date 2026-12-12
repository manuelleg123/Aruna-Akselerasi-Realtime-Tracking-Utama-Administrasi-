import type { Berkas, EntriRiwayat, KodeStatus } from "./tipe";

export const LABEL_STATUS: Record<KodeStatus, string> = {
  diterima: "Diterima",
  diperiksa: "Diperiksa PPK",
  dikembalikan: "Dikembalikan untuk perbaikan",
  ulang: "Diserahkan ulang",
  lengkap: "Lengkap",
  bayar: "Diproses pembayaran",
  selesai: "Selesai",
};

/** Status yang dianggap sudah lolos pemeriksaan. */
export const STATUS_LOLOS: readonly KodeStatus[] = ["lengkap", "bayar", "selesai"];

/** Indikator 5 langkah di detail berkas. */
export const LANGKAH = [
  "Diterima, berkas lengkap",
  "Diperiksa PPK",
  "Lengkap",
  "Pembayaran",
  "Selesai",
] as const;

const INDEKS_LANGKAH: Record<KodeStatus, number> = {
  diterima: 0,
  ulang: 0,
  diperiksa: 1,
  dikembalikan: 1,
  lengkap: 2,
  bayar: 3,
  selesai: 4,
};

/** Entri riwayat yang mengubah status (tanpa catatan pengendalian). */
export function riwayatStatus(berkas: Berkas): EntriRiwayat[] {
  return berkas.riwayat.filter((e) => e.jenis !== "catatan");
}

export function entriTerakhir(berkas: Berkas): EntriRiwayat {
  const daftar = riwayatStatus(berkas);
  return daftar[daftar.length - 1];
}

/**
 * Langkah yang sudah dilalui. Berkas yang dikembalikan saat penerimaan belum
 * sampai ke PPK, jadi langkah "Diperiksa PPK" tidak ditandai.
 */
export function langkahTercapai(berkas: Berkas): boolean[] {
  const indeks = INDEKS_LANGKAH[berkas.status];
  const kembaliSaatPenerimaan =
    berkas.status === "dikembalikan" && entriTerakhir(berkas).tahap === "penerimaan";
  return LANGKAH.map((_, n) => n <= indeks && !(kembaliSaatPenerimaan && n === 1));
}

/** Nama depan, tanpa gelar. */
export function namaPendek(nama: string): string {
  return nama.split(",")[0].trim();
}

/** Di mana berkas fisik berada sekarang. */
export function posisiBerkas(berkas: Berkas): string {
  switch (berkas.status) {
    case "dikembalikan":
      return "Pelaksana";
    case "bayar":
      return "Bendahara";
    case "selesai":
      return "Selesai";
    case "diperiksa":
    case "lengkap":
      return "PPK";
    default:
      return namaPendek(berkas.penerima);
  }
}

/** Judul entri riwayat. Pengembalian dibedakan menurut asalnya. */
export function labelEntri(entri: EntriRiwayat): string {
  if (entri.jenis === "catatan") return "Catatan pengendalian";
  if (entri.jenis === "dikembalikan") {
    return entri.tahap === "penerimaan"
      ? "Dikembalikan saat penerimaan (berkas belum lengkap)"
      : "Dikembalikan hasil pemeriksaan PPK";
  }
  return LABEL_STATUS[entri.jenis];
}

/** Menutup kalimat dengan titik tanpa menggandakan titik gelar, mis. "S.Tr.Stat.". */
export function denganTitik(teks: string): string {
  return teks.endsWith(".") ? teks : `${teks}.`;
}
