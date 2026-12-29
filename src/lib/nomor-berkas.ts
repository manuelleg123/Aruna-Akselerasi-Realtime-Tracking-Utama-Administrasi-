/**
 * Nomor berkas `SPJ-YY-NNN` (keputusan desain nomor 9): YY = dua digit tahun
 * menurut WIT, NNN = urutan dalam tahun itu, mulai dari 001. Urutan di atas
 * 999 tetap ditulis lengkap (`SPJ-26-1000`).
 */
const POLA_NOMOR = /^SPJ-(\d{2})-(\d{3,})$/;

export function formatNomorBerkas(tahun: number, urut: number): string {
  if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2099) {
    throw new Error(`Tahun nomor berkas tidak sah: ${tahun}`);
  }
  if (!Number.isInteger(urut) || urut < 1) {
    throw new Error(`Urutan nomor berkas tidak sah: ${urut}`);
  }
  return `SPJ-${String(tahun % 100).padStart(2, "0")}-${String(urut).padStart(3, "0")}`;
}

/** `null` bila bukan nomor berkas yang sah. */
export function uraiNomorBerkas(nomor: string): { tahun: number; urut: number } | null {
  const cocok = POLA_NOMOR.exec(nomor);
  if (!cocok) return null;
  const urut = Number(cocok[2]);
  if (urut < 1) return null;
  return { tahun: 2000 + Number(cocok[1]), urut };
}

/** Nomor urut terakhir per tahun dari daftar nomor. Nomor yang tidak sah diabaikan. */
export function nomorTerakhirPerTahun(nomor: Iterable<string>): Map<number, number> {
  const hasil = new Map<number, number>();
  for (const n of nomor) {
    const urai = uraiNomorBerkas(n);
    if (!urai) continue;
    hasil.set(urai.tahun, Math.max(hasil.get(urai.tahun) ?? 0, urai.urut));
  }
  return hasil;
}
