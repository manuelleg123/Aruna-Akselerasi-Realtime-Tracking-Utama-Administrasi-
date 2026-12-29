import { PESAN_SANDI_DIGANTI } from "@/lib/tujuan-aman";

/**
 * Pemberitahuan di atas form login. Teksnya tetap di kode; nilai `pesan`
 * dari URL hanya memilih kunci, jadi isi URL tidak pernah ditampilkan.
 */
const PESAN: Readonly<Record<string, string>> = {
  [PESAN_SANDI_DIGANTI]: "Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.",
};

/** Teks pemberitahuan untuk nilai `pesan`, atau `null` bila tidak dikenal. */
export function pesanLogin(nilai: string | null | undefined): string | null {
  return nilai && Object.hasOwn(PESAN, nilai) ? PESAN[nilai] : null;
}
