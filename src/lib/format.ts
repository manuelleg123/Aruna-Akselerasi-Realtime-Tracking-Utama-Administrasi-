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

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const tanggalWIT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jayapura",
});
const jamWIT = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jayapura",
});

/** "2026-11-06" → "6 Nov 2026" */
export function formatTanggal(yyyyMMdd: string): string {
  return tanggal.format(new Date(`${yyyyMMdd}T12:00:00Z`));
}

/** Waktu ISO → "6 Nov 2026, 08.17" (WIT). */
export function formatWaktu(iso: string): string {
  const d = new Date(iso);
  return `${tanggalWIT.format(d)}, ${jamWIT.format(d)}`;
}

/** 7 dari 20 → "35,0%". Tanpa pembagi → "–". */
export function formatRasio(jumlah: number, dari: number): string {
  if (!dari) return "–";
  return `${((jumlah / dari) * 100).toLocaleString("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}
