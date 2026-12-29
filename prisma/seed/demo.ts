/**
 * Memeriksa berkas demo (prisma/seed-data/berkas_demo.json, bentuk tipe
 * `Berkas`) dan memetakannya ke baris tabel. Fungsi murni: nama orang, tim,
 * kegiatan, dan tujuan diubah menjadi id lewat peta yang diberikan pemanggil.
 */
import {
  KODE_KELENGKAPAN,
  KODE_PEMERIKSAAN,
  KODE_STATUS,
  TAHAP_KEMBALI,
  type Berkas,
  type KodeStatus,
} from "@/lib/alur/tipe";
import { uraiNomorBerkas } from "@/lib/nomor-berkas";
import { tanggalSah } from "./data-awal";

/** Awalan nomor surat tugas berkas demo. `db:hapus:demo` menghapus berdasarkan awalan ini. */
export const AWALAN_ST_DEMO = "DUMMY-";

const NILAI_KELENGKAPAN = ["ada", "tidak", "na"] as const;
const NILAI_PEMERIKSAAN = ["sesuai", "perbaikan", "na"] as const;

export type PetaId = {
  pegawai: Map<string, number>;
  tim: Map<string, number>;
  kegiatan: Map<string, number>;
  tujuan: Map<string, number>;
};

export type BarisBerkasDemo = {
  nomor: string;
  pelaksanaId: number;
  timId: number;
  kegiatanId: number;
  tujuanId: number;
  nomorSt: string;
  tanggalMulai: Date;
  tanggalSelesai: Date;
  penyerah: string;
  penerimaId: number;
  status: KodeStatus;
  kelengkapan: { kode: string; nilai: "ada" | "tidak" | "na" | "kosong" }[];
  pemeriksaan: {
    kode: string;
    nilai: "sesuai" | "perbaikan" | "na" | "kosong";
    catatan: string | null;
    catatanSebelumnya: string | null;
  }[];
  riwayat: {
    jenis: KodeStatus | "catatan";
    tahapKembali: (typeof TAHAP_KEMBALI)[number] | null;
    keterangan: string | null;
    olehId: number;
    waktu: Date;
    butir: { kode: string; catatan: string }[];
  }[];
};

export class GalatDemo extends Error {
  constructor(readonly daftar: string[]) {
    super(`Berkas demo tidak valid:\n${daftar.map((g) => `  - ${g}`).join("\n")}`);
    this.name = "GalatDemo";
  }
}

function termasuk<T extends string>(daftar: readonly T[], nilai: unknown): nilai is T {
  return typeof nilai === "string" && (daftar as readonly string[]).includes(nilai);
}

/** "yyyy-MM-dd" menjadi Date UTC tengah malam, cocok untuk kolom DATE. */
export function keTanggalDb(nilai: string): Date {
  return new Date(`${nilai}T00:00:00.000Z`);
}

export function petakanBerkasDemo(daftar: unknown, peta: PetaId): BarisBerkasDemo[] {
  const galat: string[] = [];
  if (!Array.isArray(daftar)) throw new GalatDemo(["isi file harus berupa array berkas."]);

  const nomorTerlihat = new Set<string>();
  const hasil = (daftar as Berkas[]).map((b, i): BarisBerkasDemo | null => {
    const di = `berkas ke-${i + 1}${typeof b?.id === "string" ? ` (${b.id})` : ""}`;
    const awal = galat.length;

    function id(jenis: keyof PetaId, nama: unknown, kolom: string): number {
      const nilai = typeof nama === "string" ? peta[jenis].get(nama) : undefined;
      if (nilai === undefined) galat.push(`${di}: ${kolom} "${String(nama)}" tidak ada di data awal.`);
      return nilai ?? 0;
    }

    if (typeof b.id !== "string" || !uraiNomorBerkas(b.id)) {
      galat.push(`${di}: nomor berkas harus berbentuk SPJ-YY-NNN.`);
    } else if (nomorTerlihat.has(b.id)) {
      galat.push(`${di}: nomor berkas ganda.`);
    } else {
      nomorTerlihat.add(b.id);
    }
    if (typeof b.nomorST !== "string" || !b.nomorST.startsWith(AWALAN_ST_DEMO)) {
      galat.push(`${di}: nomor surat tugas demo harus diawali "${AWALAN_ST_DEMO}".`);
    }
    for (const kolom of ["mulai", "selesai"] as const) {
      if (typeof b[kolom] !== "string" || !tanggalSah(b[kolom])) {
        galat.push(`${di}: tanggal ${kolom} harus yyyy-MM-dd.`);
      }
    }
    if (typeof b.penyerah !== "string" || !b.penyerah.trim()) galat.push(`${di}: penyerah kosong.`);
    if (!termasuk(KODE_STATUS, b.status)) galat.push(`${di}: status "${String(b.status)}" tidak dikenal.`);

    const pelaksanaId = id("pegawai", b.pelaksana, "pelaksana");
    const penerimaId = id("pegawai", b.penerima, "penerima");
    const timId = id("tim", b.tim, "tim");
    const kegiatanId = id("kegiatan", b.kegiatan, "kegiatan");
    const tujuanId = id("tujuan", b.tujuan, "tujuan");

    const kelengkapan = KODE_KELENGKAPAN.map((kode) => {
      const nilai = b.kelengkapan?.[kode];
      if (nilai !== null && nilai !== undefined && !termasuk(NILAI_KELENGKAPAN, nilai)) {
        galat.push(`${di}: nilai kelengkapan ${kode} "${String(nilai)}" tidak dikenal.`);
      }
      return { kode, nilai: termasuk(NILAI_KELENGKAPAN, nilai) ? nilai : ("kosong" as const) };
    });
    for (const kode of Object.keys(b.kelengkapan ?? {})) {
      if (!termasuk(KODE_KELENGKAPAN, kode)) galat.push(`${di}: butir kelengkapan "${kode}" tidak dikenal.`);
    }

    const pemeriksaan = KODE_PEMERIKSAAN.map((kode) => {
      const butir = b.pemeriksaan?.[kode];
      const nilai = butir?.nilai;
      if (nilai !== null && nilai !== undefined && !termasuk(NILAI_PEMERIKSAAN, nilai)) {
        galat.push(`${di}: nilai pemeriksaan ${kode} "${String(nilai)}" tidak dikenal.`);
      }
      return {
        kode,
        nilai: termasuk(NILAI_PEMERIKSAAN, nilai) ? nilai : ("kosong" as const),
        catatan: butir?.catatan ?? null,
        catatanSebelumnya: butir?.catatanSebelumnya ?? null,
      };
    });
    for (const kode of Object.keys(b.pemeriksaan ?? {})) {
      if (!termasuk(KODE_PEMERIKSAAN, kode)) galat.push(`${di}: butir pemeriksaan "${kode}" tidak dikenal.`);
    }

    const riwayatMentah = Array.isArray(b.riwayat) ? b.riwayat : [];
    if (riwayatMentah.length === 0) galat.push(`${di}: riwayat kosong.`);
    else if (riwayatMentah[0].jenis !== "diterima") {
      galat.push(`${di}: entri riwayat pertama harus "diterima".`);
    }
    let waktuSebelumnya = -Infinity;
    const riwayat = riwayatMentah.map((r, j) => {
      const dj = `${di} riwayat ke-${j + 1}`;
      const jenisSah = r.jenis === "catatan" || termasuk(KODE_STATUS, r.jenis);
      if (!jenisSah) galat.push(`${dj}: jenis "${String(r.jenis)}" tidak dikenal.`);
      const waktu = new Date(r.waktu);
      if (typeof r.waktu !== "string" || Number.isNaN(waktu.getTime())) {
        galat.push(`${dj}: waktu tidak sah.`);
      } else if (waktu.getTime() < waktuSebelumnya) {
        galat.push(`${dj}: waktu lebih awal dari entri sebelumnya.`);
      } else {
        waktuSebelumnya = waktu.getTime();
      }
      if (r.jenis === "dikembalikan") {
        if (!termasuk(TAHAP_KEMBALI, r.tahap)) galat.push(`${dj}: tahap pengembalian tidak sah.`);
      } else if (r.tahap !== undefined || r.butir !== undefined) {
        galat.push(`${dj}: tahap dan butir hanya untuk jenis "dikembalikan".`);
      }
      const kodeSah = [...KODE_KELENGKAPAN, ...KODE_PEMERIKSAAN] as string[];
      const butir = (r.butir ?? []).map((x) => {
        if (!kodeSah.includes(x.kode)) galat.push(`${dj}: butir "${x.kode}" tidak dikenal.`);
        return { kode: x.kode, catatan: x.catatan ?? "" };
      });
      return {
        jenis: r.jenis,
        tahapKembali: r.jenis === "dikembalikan" && termasuk(TAHAP_KEMBALI, r.tahap) ? r.tahap : null,
        keterangan: r.keterangan ?? null,
        olehId: id("pegawai", r.oleh, `${dj}: pencatat`),
        waktu,
        butir,
      };
    });

    // Keputusan desain nomor 4: status sama dengan entri status terakhir.
    const statusTerakhir = [...riwayatMentah].reverse().find((r) => r.jenis !== "catatan")?.jenis;
    if (statusTerakhir && statusTerakhir !== b.status) {
      galat.push(`${di}: status "${b.status}" tidak sama dengan entri status terakhir "${statusTerakhir}".`);
    }

    if (galat.length > awal) return null;
    return {
      nomor: b.id,
      pelaksanaId,
      timId,
      kegiatanId,
      tujuanId,
      nomorSt: b.nomorST,
      tanggalMulai: keTanggalDb(b.mulai),
      tanggalSelesai: keTanggalDb(b.selesai),
      penyerah: b.penyerah.trim(),
      penerimaId,
      status: b.status,
      kelengkapan,
      pemeriksaan,
      riwayat,
    };
  });

  if (galat.length > 0) throw new GalatDemo(galat);
  return hasil as BarisBerkasDemo[];
}
