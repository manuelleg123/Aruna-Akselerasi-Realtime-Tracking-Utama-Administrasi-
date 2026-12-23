import { entriTerakhir, namaPendek } from "./status";
import type { Berkas, DataAruna, Pengguna } from "./tipe";

/** Pilihan "semua anggota tim" untuk penanggung jawab kegiatan. */
export const SEMUA_ANGGOTA = "*";

/**
 * Semua orang yang bisa menjadi pelaksana perjalanan dinas: semua pengguna
 * (termasuk Pimpinan, PPK, Bendahara, dan Administrator), ditambah pegawai
 * yang belum punya akun. Tim mengikuti data pengguna terbaru.
 */
export function daftarPelaksana(data: DataAruna): { nama: string; tim: string }[] {
  const peta = new Map<string, string>();
  for (const u of data.pengguna) {
    peta.set(u.nama, u.tim ?? data.pegawai.find((p) => p.nama === u.nama)?.tim ?? "Umum");
  }
  for (const p of data.pegawai) {
    if (!peta.has(p.nama)) peta.set(p.nama, p.tim);
  }
  return [...peta].map(([nama, tim]) => ({ nama, tim }));
}

export type TampilanLacak = {
  judul: string;
  /** null = pengguna tidak bisa memilih SPJ milik orang lain. */
  pilihan: { nilai: string; label: string }[] | null;
  nilaiTerpilih: string;
  /** Tampilkan nama pelaksana di kartu (tampilan tim). */
  tampilkanNama: boolean;
  berkas: Berkas[];
};

const terbaruDulu = (a: Berkas, b: Berkas) =>
  entriTerakhir(b).waktu.localeCompare(entriTerakhir(a).waktu);

/**
 * Isi halaman Lacak SPJ untuk `pengguna`.
 * - Pelaksana: SPJ sendiri, tanpa yang Selesai.
 * - PJ kegiatan: SPJ timnya termasuk Selesai, atau SPJ satu anggota tim.
 * - Role lain: SPJ sendiri atau pegawai mana pun, tanpa yang Selesai.
 * - Administrator: tetap bisa memilih SPJ pegawai mana pun, apa pun role asalnya.
 */
export function tampilanLacak(
  pengguna: Pengguna,
  data: DataAruna,
  pilihan: string | null,
): TampilanLacak {
  const pelaksana = daftarPelaksana(data);
  const diri = { nilai: pengguna.nama, label: `Saya sendiri (${namaPendek(pengguna.nama)})` };
  const judulUntuk = (nama: string) =>
    nama === pengguna.nama ? "SPJ saya" : `SPJ ${namaPendek(nama)}`;

  if (pengguna.role === "pelaksana" && !pengguna.admin) {
    return {
      judul: "SPJ saya",
      pilihan: null,
      nilaiTerpilih: pengguna.nama,
      tampilkanNama: false,
      berkas: data.berkas
        .filter((b) => b.pelaksana === pengguna.nama && b.status !== "selesai")
        .sort(terbaruDulu),
    };
  }

  if (pengguna.role === "pj") {
    const tim = pengguna.tim ?? "";
    // Admin yang ber-role PJ juga bisa memilih pegawai di luar timnya.
    const anggota = pelaksana.filter(
      (p) => (pengguna.admin || p.tim === tim) && p.nama !== pengguna.nama,
    );
    const sah = [SEMUA_ANGGOTA, pengguna.nama, ...anggota.map((p) => p.nama)];
    const terpilih = pilihan && sah.includes(pilihan) ? pilihan : SEMUA_ANGGOTA;
    const semua = terpilih === SEMUA_ANGGOTA;
    return {
      judul: semua ? `SPJ Tim ${tim}` : judulUntuk(terpilih),
      pilihan: [
        { nilai: SEMUA_ANGGOTA, label: `Semua anggota Tim ${tim}` },
        diri,
        ...anggota.map((p) => ({ nilai: p.nama, label: p.nama })),
      ],
      nilaiTerpilih: terpilih,
      tampilkanNama: semua,
      berkas: data.berkas
        .filter((b) =>
          semua ? b.tim === tim || b.pelaksana === pengguna.nama : b.pelaksana === terpilih,
        )
        .sort(terbaruDulu),
    };
  }

  const lain = pelaksana.filter((p) => p.nama !== pengguna.nama);
  const terpilih =
    pilihan && (pilihan === pengguna.nama || lain.some((p) => p.nama === pilihan))
      ? pilihan
      : pengguna.nama;
  return {
    judul: judulUntuk(terpilih),
    pilihan: [diri, ...lain.map((p) => ({ nilai: p.nama, label: p.nama }))],
    nilaiTerpilih: terpilih,
    tampilkanNama: false,
    berkas: data.berkas
      .filter((b) => b.pelaksana === terpilih && b.status !== "selesai")
      .sort(terbaruDulu),
  };
}
