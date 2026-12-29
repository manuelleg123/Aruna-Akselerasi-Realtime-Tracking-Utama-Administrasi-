import { connection } from "next/server";

/**
 * Cek ringan bahwa server terjangkau, dipakai penyegaran berkala
 * (src/lib/penyegaran.ts) sebelum `router.refresh()`. Tidak membaca sesi atau
 * database dan tidak mengembalikan isi apa pun. `connection()` membuatnya
 * dijawab saat diminta, bukan hasil prerender, dan `no-store` mencegah
 * jawabannya disimpan cache peramban atau proxy.
 */
export async function GET() {
  await connection();
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
