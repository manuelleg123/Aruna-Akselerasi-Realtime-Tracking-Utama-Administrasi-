/** Jeda penyegaran berkala (keputusan desain nomor 13). */
export const JEDA_PENYEGARAN_MS = 60_000;
/** Batas waktu cek server sebelum menyegarkan. */
export const BATAS_CEK_SERVER_MS = 5_000;
/** Alamat cek server (src/app/api/sehat/route.ts). */
export const ALAMAT_CEK_SERVER = "/api/sehat";

type Dokumen = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

/**
 * `true` bila server menjawab `ALAMAT_CEK_SERVER` dengan sukses dalam `batas`
 * milidetik. Gagal jaringan, jawaban bukan 2xx, atau lewat batas waktu =
 * `false`; tidak pernah melempar galat.
 */
export async function serverTerjangkau(
  ambil: typeof fetch = fetch,
  batas: number = BATAS_CEK_SERVER_MS,
): Promise<boolean> {
  const pengendali = new AbortController();
  let pewaktu: ReturnType<typeof setTimeout> | undefined;
  const habisWaktu = new Promise<false>((selesai) => {
    pewaktu = setTimeout(() => {
      pengendali.abort();
      selesai(false);
    }, batas);
  });
  const cek = ambil(ALAMAT_CEK_SERVER, { cache: "no-store", signal: pengendali.signal })
    .then((r) => r.ok)
    .catch(() => false);
  try {
    return await Promise.race([cek, habisWaktu]);
  } finally {
    clearTimeout(pewaktu);
  }
}

/**
 * Menjalankan `segarkan` setiap `jeda` milidetik, hanya saat tab terlihat dan
 * hanya bila `periksa` (cek server) berhasil. Bila cek gagal, putaran itu
 * dilewati dan dicoba lagi di putaran berikutnya, jadi data yang sedang tampil
 * tidak diganti layar galat saat jaringan putus. Saat tab kembali terlihat dan
 * penyegaran terakhir yang berhasil sudah lewat `jeda`, langsung dicoba sekali.
 * Cek tidak pernah tumpang tindih. Mengembalikan fungsi untuk berhenti.
 */
export function mulaiPenyegaran(
  segarkan: () => void,
  dokumen: Dokumen,
  periksa: () => Promise<boolean> = () => serverTerjangkau(),
  jeda: number = JEDA_PENYEGARAN_MS,
): () => void {
  let terakhir = Date.now();
  let sedangCek = false;
  let berhenti = false;
  const terlihat = () => dokumen.visibilityState === "visible";

  const coba = async () => {
    if (sedangCek || !terlihat()) return;
    sedangCek = true;
    try {
      const ok = await periksa().catch(() => false);
      // Tab bisa disembunyikan atau halaman ditinggalkan selama cek berjalan.
      if (ok && !berhenti && terlihat()) {
        terakhir = Date.now();
        segarkan();
      }
    } finally {
      sedangCek = false;
    }
  };

  const pewaktu = setInterval(() => void coba(), jeda);
  const saatTerlihat = () => {
    if (Date.now() - terakhir >= jeda) void coba();
  };
  dokumen.addEventListener("visibilitychange", saatTerlihat);

  return () => {
    berhenti = true;
    clearInterval(pewaktu);
    dokumen.removeEventListener("visibilitychange", saatTerlihat);
  };
}
