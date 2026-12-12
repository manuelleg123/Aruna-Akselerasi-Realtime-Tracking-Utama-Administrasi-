const angka = new Intl.NumberFormat("id-ID");
const persen = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 0 });

/** 24208 → "24.208" */
export function formatAngka(nilai: number): string {
  return angka.format(nilai);
}

/** 0,42 → "42%" */
export function formatPersen(rasio: number): string {
  return persen.format(rasio);
}
