/**
 * `npm run db:seed`: mengisi data referensi, pegawai, akun, penunjukan pejabat,
 * hari libur, batas waktu, dan hak akses menu dari CSV di prisma/seed-data/.
 *
 * - Semua file diperiksa dulu. Bila ada yang salah (termasuk tidak ada
 *   Administrator), seed berhenti tanpa menulis apa pun.
 * - Aman dijalankan berulang. Isi tabel disamakan dengan CSV: baris yang ada
 *   diperbarui, bukan digandakan. Hak akses menu dan penunjukan pejabat
 *   mengikuti CSV persis. Pegawai yang tidak ada di CSV tidak disentuh.
 * - Akun hanya dibuat bila belum ada. Kata sandi akun yang sudah ada tidak
 *   pernah diubah. Akun baru memakai SEED_KATA_SANDI_AWAL dari .env dan wajib
 *   mengganti kata sandi saat pertama masuk.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FILE_DATA_AWAL, uraiDataAwal, type DataAwal, type FileDataAwal } from "./seed/data-awal";
import { keTanggalDb } from "./seed/demo";

const FOLDER_DATA = path.join(process.cwd(), "prisma", "seed-data");
/** Sama dengan batas bawaan Better Auth (minPasswordLength, maxPasswordLength). */
const PANJANG_SANDI = { min: 8, maks: 128 };

function bacaDataAwal(): DataAwal {
  const teks = {} as Record<FileDataAwal, string>;
  const hilang: string[] = [];
  for (const file of FILE_DATA_AWAL) {
    try {
      teks[file] = readFileSync(path.join(FOLDER_DATA, file), "utf8");
    } catch {
      hilang.push(file);
    }
  }
  if (hilang.length > 0) {
    throw new Error(
      `File data awal tidak ditemukan di ${FOLDER_DATA}: ${hilang.join(", ")}.\n` +
        "File ini dibagikan di luar Git; minta ke pengelola proyek.",
    );
  }
  return uraiDataAwal(teks);
}

function kataSandiAwal(): string {
  const sandi = process.env.SEED_KATA_SANDI_AWAL ?? "";
  if (sandi.length < PANJANG_SANDI.min || sandi.length > PANJANG_SANDI.maks) {
    throw new Error(
      `SEED_KATA_SANDI_AWAL di .env wajib diisi, ${PANJANG_SANDI.min}-${PANJANG_SANDI.maks} karakter. ` +
        "Kata sandi ini dipakai untuk akun baru, yang wajib menggantinya saat pertama masuk.",
    );
  }
  return sandi;
}

async function simpanDataAwal(data: DataAwal) {
  await prisma.$transaction(
    async (tx) => {
      for (const [nama, daftar] of [
        ["tim", data.tim],
        ["kegiatan", data.kegiatan],
        ["tujuan", data.tujuan],
      ] as const) {
        for (const r of daftar) {
          const args = { where: { nama: r.nama }, update: { aktif: r.aktif }, create: r };
          if (nama === "tim") await tx.tim.upsert(args);
          else if (nama === "kegiatan") await tx.kegiatan.upsert(args);
          else await tx.tujuan.upsert(args);
        }
      }

      for (const h of data.hariLibur) {
        const tanggal = keTanggalDb(h.tanggal);
        await tx.hariLibur.upsert({
          where: { tanggal },
          update: { keterangan: h.keterangan, jenis: h.jenis },
          create: { tanggal, keterangan: h.keterangan, jenis: h.jenis },
        });
      }

      for (const b of data.batasWaktu) {
        await tx.batasWaktu.upsert({
          where: { kode: b.kode },
          update: { hariKerja: b.hariKerja },
          create: b,
        });
      }

      // Hak akses disamakan persis dengan CSV.
      await tx.hakAksesMenu.deleteMany({
        where: { NOT: { OR: data.hakAkses.map((h) => ({ role: h.role, menu: h.menu })) } },
      });
      await tx.hakAksesMenu.createMany({ data: data.hakAkses, skipDuplicates: true });

      const timId = new Map((await tx.tim.findMany()).map((t) => [t.nama, t.id]));
      for (const p of data.pegawai) {
        const isi = {
          jabatan: p.jabatan,
          role: p.role,
          timId: p.tim ? timId.get(p.tim)! : null,
          admin: p.admin,
          aktif: p.aktif,
        };
        await tx.pegawai.upsert({
          where: { nama: p.nama },
          update: isi,
          create: { nama: p.nama, ...isi },
        });
      }

      // Penunjukan disamakan persis dengan CSV. Penunjukan yang berubah orang
      // dihapus dulu agar tidak bentrok dengan aturan satu pegawai satu jabatan.
      const pegawaiId = new Map((await tx.pegawai.findMany()).map((p) => [p.nama, p.id]));
      const target = new Map(
        data.pegawai
          .filter((p) => p.penunjukan)
          .map((p) => [p.penunjukan!, pegawaiId.get(p.nama)!]),
      );
      for (const ada of await tx.penunjukanPejabat.findMany()) {
        if (target.get(ada.jabatan) !== ada.pegawaiId) {
          await tx.penunjukanPejabat.delete({ where: { jabatan: ada.jabatan } });
        }
      }
      for (const [jabatan, id] of target) {
        await tx.penunjukanPejabat.upsert({
          where: { jabatan },
          update: {},
          create: { jabatan, pegawaiId: id },
        });
      }
    },
    { timeout: 60_000 },
  );

  console.log(
    `- Referensi: ${data.tim.length} tim, ${data.kegiatan.length} kegiatan, ${data.tujuan.length} tujuan.`,
  );
  console.log(
    `- Pengaturan: ${data.hariLibur.length} hari libur, ${data.batasWaktu.length} batas waktu, ${data.hakAkses.length} hak akses menu.`,
  );
  console.log(
    `- Pegawai: ${data.pegawai.length} baris, penunjukan ${data.pegawai
      .filter((p) => p.penunjukan)
      .map((p) => p.penunjukan)
      .join(", ")}, Administrator ${data.pegawai.filter((p) => p.admin).length} orang.`,
  );
}

/**
 * Membuat akun Better Auth untuk pegawai yang punya username tetapi belum
 * punya akun, lalu menghubungkannya ke baris pegawai. Pendaftaran mandiri
 * dimatikan, jadi akun dibuat lewat internal adapter: data user plus akun
 * "credential" berisi hash kata sandi.
 */
async function simpanAkun(data: DataAwal) {
  const ctx = await auth.$context;
  let sandi: string | null = null;
  const hitung = { dibuat: 0, dihubungkan: 0, tetap: 0 };

  for (const p of data.pegawai) {
    if (!p.username || !p.email) continue;
    const pegawai = await prisma.pegawai.findUniqueOrThrow({
      where: { nama: p.nama },
      include: { user: true },
    });
    if (pegawai.user && pegawai.user.username !== p.username) {
      console.warn(
        `  ! ${p.nama} sudah terhubung ke akun "${pegawai.user.username}", bukan "${p.username}". Dilewati.`,
      );
      continue;
    }

    const ada = pegawai.user ?? (await prisma.user.findUnique({ where: { username: p.username } }));
    let userId: string;
    if (ada) {
      const pemilik = await prisma.pegawai.findUnique({ where: { userId: ada.id } });
      if (pemilik && pemilik.id !== pegawai.id) {
        throw new Error(`Akun "${p.username}" sudah dipakai pegawai lain (${pemilik.nama}).`);
      }
      userId = ada.id;
    } else {
      const emailDipakai = await prisma.user.findUnique({ where: { email: p.email } });
      if (emailDipakai) {
        throw new Error(
          `Email ${p.email} (${p.nama}) sudah dipakai akun "${emailDipakai.username}".`,
        );
      }
      // Periksa kata sandi sebelum membuat akun, agar tidak ada akun tanpa sandi.
      sandi ??= kataSandiAwal();
      const baru = await ctx.internalAdapter.createUser(
        {
          name: p.nama,
          email: p.email,
          username: p.username,
          displayUsername: p.username,
        },
        { method: "seed" },
      );
      userId = baru.id;
    }

    // Akun bisa sudah ada tanpa kata sandi bila seed sebelumnya terhenti di tengah.
    const punyaSandi = await prisma.account.findFirst({
      where: { userId, providerId: "credential" },
    });
    let sandiBaru = false;
    if (!punyaSandi) {
      sandi ??= kataSandiAwal();
      await ctx.internalAdapter.linkAccount({
        userId,
        providerId: "credential",
        accountId: userId,
        password: await ctx.password.hash(sandi),
      });
      sandiBaru = true;
    }

    if (pegawai.userId !== userId || sandiBaru) {
      await prisma.pegawai.update({
        where: { id: pegawai.id },
        data: { userId, ...(sandiBaru && { wajibGantiSandi: true }) },
      });
    }
    if (sandiBaru) hitung.dibuat++;
    else if (pegawai.userId !== userId) hitung.dihubungkan++;
    else hitung.tetap++;
  }

  console.log(
    `- Akun: ${hitung.dibuat} dibuat, ${hitung.dihubungkan} dihubungkan ke pegawai, ${hitung.tetap} sudah ada.`,
  );
  if (hitung.dibuat > 0) {
    console.log("  Akun baru memakai SEED_KATA_SANDI_AWAL dan wajib mengganti kata sandi saat pertama masuk.");
  }

  const tanpaPegawai = await prisma.user.findMany({
    where: { pegawai: null },
    select: { username: true },
  });
  if (tanpaPegawai.length > 0) {
    console.warn(
      `  ! ${tanpaPegawai.length} akun tidak terhubung ke pegawai: ${tanpaPegawai
        .map((u) => u.username)
        .join(", ")}. Mulai Tahap 2 akun seperti ini tidak bisa memakai aplikasi.`,
    );
  }
}

async function main() {
  console.log("Menjalankan seed data awal...");
  const data = bacaDataAwal();
  // Bila ada akun yang perlu dibuat, pastikan kata sandi awal sudah diisi
  // sebelum apa pun ditulis.
  const username = data.pegawai.flatMap((p) => (p.username ? [p.username] : []));
  const sudahAda = await prisma.user.count({ where: { username: { in: username } } });
  if (sudahAda < username.length) kataSandiAwal();
  await simpanDataAwal(data);
  await simpanAkun(data);
  console.log("Seed selesai.");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
