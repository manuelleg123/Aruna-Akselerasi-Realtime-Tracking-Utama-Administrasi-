/** Kepatuhan batas pemasukan: tepat waktu atau terlambat N hari kerja. */
export function Kepatuhan({ terlambat }: { terlambat: number }) {
  return terlambat > 0 ? (
    <span className="font-medium whitespace-nowrap text-destructive">
      Terlambat {terlambat} hari kerja
    </span>
  ) : (
    <span className="font-medium whitespace-nowrap text-success">Tepat waktu</span>
  );
}
