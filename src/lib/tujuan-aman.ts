/**
 * Tujuan setelah login atau ganti kata sandi, dari `callbackURL`. Hanya path
 * internal yang diterima agar tidak bisa dipakai untuk open redirect.
 */
export function tujuanAman(nilai: string | null | undefined, bawaan = "/dashboard"): string {
  if (nilai && nilai.startsWith("/") && !nilai.startsWith("//") && !nilai.startsWith("/\\")) {
    return nilai;
  }
  return bawaan;
}
