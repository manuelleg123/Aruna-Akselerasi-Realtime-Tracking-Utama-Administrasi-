"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { LABEL_ADMIN } from "@/lib/alur/akses";
import { namaPendek } from "@/lib/alur/status";
import { TIM, type DataAruna, type Pengguna, type Tim } from "@/lib/alur/tipe";
import { auth } from "@/lib/auth";
import { jalankanAksi } from "@/lib/data/aksi";
import { tolakAksiAkun, type JenisAksiAkun } from "@/lib/data/aturan-akun";
import { bedaAdmin, type BedaAdmin } from "@/lib/data/beda-admin";
import { keHakAkses, kePengguna } from "@/lib/data/identitas";
import { buatKataSandiAwal } from "@/lib/kata-sandi-awal";
import { prisma } from "@/lib/prisma";
import { periksaAksi } from "@/lib/sesi";
import { DOMAIN_EMAIL, skemaAksiAdmin, type AksiAdmin } from "@/lib/validasi/aksi-admin";

export type HasilAksiAdmin =
  | {
      ok: true;
      pesan: string | null;
      /**
       * Kata sandi awal (akun baru atau reset). Hanya dikirim sekali di jawaban
       * ini; yang disimpan di database hanya hash-nya.
       */
      kataSandi?: { nama: string; username: string; kataSandi: string };
    }
  | { ok: false; pesan: string };

type Tx = Prisma.TransactionClient;

class TolakAksi extends Error {}
const tolak = (pesan: string): never => {
  throw new TolakAksi(pesan);
};

const PILIH_PEGAWAI = {
  id: true,
  userId: true,
  nama: true,
  jabatan: true,
  role: true,
  admin: true,
  aktif: true,
  wajibGantiSandi: true,
  tim: { select: { nama: true } },
  penunjukan: { select: { jabatan: true } },
  user: { select: { username: true } },
} satisfies Prisma.PegawaiSelect;

const timSah = (nama: string | undefined): Tim =>
  (TIM as readonly string[]).includes(nama ?? "") ? (nama as Tim) : "Umum";

/**
 * Mengunci semua baris pegawai sampai transaksi selesai, lalu memuat data
 * Panel Admin terbaru. Dua admin yang menyimpan bersamaan diproses
 * bergantian, jadi batas dua Administrator, satu Pimpinan, dan satu orang per
 * jabatan diperiksa atas data yang sudah memuat perubahan admin lain.
 */
async function kunciDanMuat(tx: Tx) {
  await tx.$queryRaw`SELECT id FROM pegawai ORDER BY id FOR UPDATE`;
  const [baris, hak, tim] = await Promise.all([
    tx.pegawai.findMany({ select: PILIH_PEGAWAI, orderBy: { id: "asc" } }),
    tx.hakAksesMenu.findMany(),
    tx.tim.findMany({ select: { id: true, nama: true } }),
  ]);
  const data: DataAruna = {
    berkas: [],
    // Aturan alur (satu Pimpinan, dua Administrator, pejabat) dihitung atas pegawai aktif berakun.
    pengguna: baris.filter((p) => p.userId && p.aktif).map(kePengguna),
    pegawai: baris
      .filter((p) => !p.userId && p.aktif)
      .map((p) => ({ nama: p.nama, tim: timSah(p.tim?.nama) })),
    hakAkses: keHakAkses(hak),
    kegiatan: [],
    distrik: [],
    urutBerkas: 1,
    urutPengguna: Math.max(0, ...baris.map((p) => p.id)) + 1,
  };
  return { data, baris, timId: new Map(tim.map((t) => [t.nama, t.id])) };
}

/** Pelaku dari data terbaru di transaksi: harus masih Administrator aktif. */
function pelakuSegar(data: DataAruna, pegawaiId: number): Pengguna {
  const oleh = data.pengguna.find((u) => u.id === String(pegawaiId));
  if (!oleh?.admin) return tolak(`Hanya ${LABEL_ADMIN} aktif yang bisa memakai Panel Admin.`);
  return oleh;
}

async function simpanBeda(
  tx: Tx,
  beda: BedaAdmin,
  timId: Map<string, number>,
  olehId: number,
) {
  for (const p of beda.pegawai) {
    await tx.pegawai.update({
      where: { id: Number(p.id) },
      data: {
        ...(p.role && { role: p.role }),
        ...(p.tim !== undefined && { timId: p.tim === null ? null : (timId.get(p.tim) ?? tolak(`Tim ${p.tim} tidak ada.`)) }),
        ...(p.admin !== undefined && { admin: p.admin }),
      },
    });
  }
  // Hapus dulu semua jabatan yang berubah, lalu isi lagi, agar aturan satu
  // pegawai satu jabatan (kunci unik pegawai_id) tidak bentrok di tengah jalan.
  for (const { jabatan } of beda.penunjukan) {
    await tx.penunjukanPejabat.deleteMany({ where: { jabatan } });
  }
  for (const { jabatan, id } of beda.penunjukan) {
    if (id) {
      await tx.penunjukanPejabat.create({
        data: { jabatan, pegawaiId: Number(id), ditunjukOlehId: olehId },
      });
    }
  }
  const keDb = (m: string) => (m === "serah-terima" ? "serah_terima" : m) as "dashboard";
  for (const h of beda.hakAkses.hapus) {
    await tx.hakAksesMenu.deleteMany({ where: { role: h.role, menu: keDb(h.menu) } });
  }
  if (beda.hakAkses.tambah.length > 0) {
    await tx.hakAksesMenu.createMany({
      data: beda.hakAkses.tambah.map((h) => ({ role: h.role, menu: keDb(h.menu) })),
      skipDuplicates: true,
    });
  }
}

type Rahasia = { kataSandi: string; hash: string };

/** Kata sandi acak dan hash-nya, dibuat sebelum transaksi agar kunci tidak tertahan lama. */
async function buatRahasia(): Promise<Rahasia> {
  const kataSandi = buatKataSandiAwal();
  const ctx = await auth.$context;
  return { kataSandi, hash: await ctx.password.hash(kataSandi) };
}

/**
 * Tambah pengguna: membuat akun Better Auth (user dan akun credential berisi
 * hash kata sandi) di transaksi yang sama. Bila nama sudah ada sebagai pegawai
 * tanpa akun, akunnya dihubungkan ke pegawai itu, bukan membuat baris baru
 * (keputusan desain nomor 1).
 */
async function tambahPengguna(
  tx: Tx,
  aksi: Extract<AksiAdmin, { jenis: "tambahPengguna" }>,
  pegawaiId: number,
  rahasia: Rahasia,
): Promise<HasilAksiAdmin> {
  const { data, baris, timId } = await kunciDanMuat(tx);
  const oleh = pelakuSegar(data, pegawaiId);
  const { username } = aksi;
  const email = `${username}@${DOMAIN_EMAIL}`;

  const sama = baris.find((p) => p.nama.toLowerCase() === aksi.input.nama.trim().toLowerCase());
  if (sama?.userId) {
    return tolak(
      sama.aktif
        ? "Pengguna dengan nama ini sudah ada."
        : "Pengguna dengan nama ini sudah ada tetapi nonaktif. Aktifkan dari Daftar Pengguna.",
    );
  }
  const akun = await tx.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { username: true },
  });
  if (akun) return tolak(`Username ${username} sudah dipakai.`);

  const hasil = jalankanAksi(data, { jenis: "tambahPengguna", input: aksi.input }, {
    oleh,
    waktu: new Date().toISOString(),
  });
  if (!hasil.ok) return tolak(hasil.pesan);
  const [baru] = bedaAdmin(data, hasil.data).penggunaBaru;
  if (!baru) throw new Error("Pengguna baru tidak ada di hasil aksi.");

  const userId = randomBytes(16).toString("hex");
  const sekarang = new Date();
  await tx.user.create({
    data: {
      id: userId,
      name: baru.nama,
      email,
      emailVerified: false,
      username,
      displayUsername: username,
      createdAt: sekarang,
      updatedAt: sekarang,
    },
  });
  await tx.account.create({
    data: {
      id: randomBytes(16).toString("hex"),
      accountId: userId,
      providerId: "credential",
      userId,
      password: rahasia.hash,
      createdAt: sekarang,
      updatedAt: sekarang,
    },
  });
  const isi = {
    jabatan: baru.jabatan,
    role: baru.role,
    timId: baru.tim ? (timId.get(baru.tim) ?? tolak(`Tim ${baru.tim} tidak ada.`)) : null,
    userId,
    aktif: true,
    wajibGantiSandi: true,
  };
  if (sama) {
    await tx.pegawai.update({ where: { id: sama.id }, data: isi });
  } else {
    await tx.pegawai.create({ data: { nama: baru.nama, ...isi } });
  }
  return {
    ok: true,
    pesan: sama
      ? `Akun dibuat dan dihubungkan ke data pegawai ${namaPendek(baru.nama)} yang sudah ada.`
      : hasil.pesan,
    kataSandi: { nama: baru.nama, username, kataSandi: rahasia.kataSandi },
  };
}

/** Reset kata sandi, nonaktifkan, atau aktifkan lagi. Reset dan nonaktif mengakhiri semua sesi. */
async function aksiAkun(
  tx: Tx,
  jenis: JenisAksiAkun,
  id: string,
  pegawaiId: number,
  rahasia: Rahasia | null,
): Promise<HasilAksiAdmin> {
  const { data, baris } = await kunciDanMuat(tx);
  const oleh = pelakuSegar(data, pegawaiId);
  const p = baris.find((x) => String(x.id) === id && x.userId);
  const sasaran = p && { ...kePengguna(p), aktif: p.aktif };
  const alasan = tolakAksiAkun(jenis, oleh, sasaran, data.pengguna);
  if (alasan) return tolak(alasan);
  const { userId, nama } = p!;
  const pendek = namaPendek(nama);

  switch (jenis) {
    case "resetSandi": {
      const { count } = await tx.account.updateMany({
        where: { userId: userId!, providerId: "credential" },
        data: { password: rahasia!.hash, updatedAt: new Date() },
      });
      if (count === 0) {
        await tx.account.create({
          data: {
            id: randomBytes(16).toString("hex"),
            accountId: userId!,
            providerId: "credential",
            userId: userId!,
            password: rahasia!.hash,
          },
        });
      }
      await tx.pegawai.update({ where: { id: p!.id }, data: { wajibGantiSandi: true } });
      await tx.session.deleteMany({ where: { userId: userId! } });
      return {
        ok: true,
        pesan: `Kata sandi ${pendek} direset dan semua sesinya diakhiri.`,
        kataSandi: { nama, username: p!.user?.username ?? "", kataSandi: rahasia!.kataSandi },
      };
    }
    case "nonaktifkan":
      await tx.pegawai.update({ where: { id: p!.id }, data: { aktif: false } });
      await tx.session.deleteMany({ where: { userId: userId! } });
      return { ok: true, pesan: `${pendek} dinonaktifkan dan semua sesinya diakhiri.` };
    case "aktifkan":
      await tx.pegawai.update({ where: { id: p!.id }, data: { aktif: true } });
      return { ok: true, pesan: `${pendek} diaktifkan lagi.` };
  }
}

/** Ubah role, tim, penunjukan, Administrator, dan hak akses lewat `jalankanAksi`. */
async function aksiData(
  tx: Tx,
  aksi: Extract<AksiAdmin, { jenis: "ubahRole" | "ubahTim" | "tunjuk" | "tunjukAdmin" | "lepasAdmin" | "ubahAkses" }>,
  pegawaiId: number,
): Promise<HasilAksiAdmin> {
  const { data, baris, timId } = await kunciDanMuat(tx);
  const oleh = pelakuSegar(data, pegawaiId);
  const idSasaran = "id" in aksi ? aksi.id : null;
  const nonaktif = idSasaran && baris.find((p) => String(p.id) === idSasaran && p.userId && !p.aktif);
  if (nonaktif) return tolak(`${namaPendek(nonaktif.nama)} nonaktif. Aktifkan dulu.`);

  const hasil = jalankanAksi(data, aksi, { oleh, waktu: new Date().toISOString() });
  if (!hasil.ok) return tolak(hasil.pesan);
  await simpanBeda(tx, bedaAdmin(data, hasil.data), timId, pegawaiId);
  return { ok: true, pesan: hasil.pesan };
}

/**
 * Server action untuk semua aksi Panel Admin (Tahap 5): tambah pengguna,
 * ubah role dan tim, penunjukan pejabat dan Administrator, matriks hak
 * akses, reset kata sandi, serta menonaktifkan dan mengaktifkan pengguna.
 * Pola sama dengan aksi berkas: periksa hak Administrator di server, kunci
 * data terkait, jalankan aturan, lalu simpan dalam satu transaksi.
 */
export async function jalankanAksiAdmin(masukan: unknown): Promise<HasilAksiAdmin> {
  const cek = skemaAksiAdmin.safeParse(masukan);
  if (!cek.success) return { ok: false, pesan: cek.error.issues[0]?.message ?? "Permintaan tidak valid." };
  const aksi = cek.data;

  const periksa = await periksaAksi("admin");
  if (!periksa.ok) return { ok: false, pesan: periksa.pesan };
  const { pegawaiId } = periksa.identitas;

  const rahasia =
    aksi.jenis === "tambahPengguna" || aksi.jenis === "resetSandi" ? await buatRahasia() : null;

  let hasil: HasilAksiAdmin;
  try {
    hasil = await prisma.$transaction(
      (tx) => {
        switch (aksi.jenis) {
          case "tambahPengguna":
            return tambahPengguna(tx, aksi, pegawaiId, rahasia!);
          case "resetSandi":
          case "nonaktifkan":
          case "aktifkan":
            return aksiAkun(tx, aksi.jenis, aksi.id, pegawaiId, rahasia);
          default:
            return aksiData(tx, aksi, pegawaiId);
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 },
    );
  } catch (e) {
    if (e instanceof TolakAksi) {
      hasil = { ok: false, pesan: e.message };
    } else if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      hasil = { ok: false, pesan: "Data bentrok dengan perubahan lain. Muat ulang lalu coba lagi." };
    } else {
      throw e;
    }
  }
  if (hasil.ok) refresh();
  return hasil;
}
