/**
 * `npm run db:seed`: mengisi data referensi, pegawai, akun, penunjukan pejabat,
 * hari libur, batas waktu, dan hak akses menu dari CSV di prisma/seed-data/.
 *
 * - Semua file diperiksa dulu. Bila ada yang salah (termasuk tidak ada
 *   Administrator), seed berhenti tanpa menulis apa pun.
 * - Bawaannya hanya MENAMBAH data yang belum ada, jadi aman dijalankan ulang
 *   tanpa mengubah data yang sudah disimpan dari Panel Admin: referensi, hari
 *   libur, dan batas waktu yang belum ada ditambahkan; pegawai baru dibuat
 *   beserta role, tim, penunjukan, dan Administrator dari CSV; pegawai yang
 *   sudah ada tidak diubah; hak akses menu hanya diisi bila tabelnya kosong.
 * - `npm run db:seed:timpa` (`prisma db seed -- --timpa`) menyamakan isi tabel dengan CSV: baris yang
 *   ada ditimpa, hak akses menu dan penunjukan pejabat mengikuti CSV persis.
 *   Pegawai yang tidak ada di CSV tetap tidak disentuh.
 * - Kedua mode menulis dalam satu transaksi. Bila hasil akhirnya melanggar
 *   batas (dua Administrator, satu Pimpinan aktif, minimal satu
 *   Administrator), seluruh transaksi dibatalkan dan akun tidak dibuat.
 * - Akun hanya dibuat bila belum ada. Kata sandi akun yang sudah ada tidak
 *   pernah diubah. Akun baru memakai SEED_KATA_SANDI_AWAL dari .env dan wajib
 *   mengganti kata sandi saat pertama masuk.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { auth } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  FILE_DATA_AWAL,
  periksaHasilSeed,
  uraiDataAwal,
  type DataAwal,
  type FileDataAwal,
} from "./seed/data-awal";
import { keTanggalDb } from "./seed/demo";

const FOLDER_DATA = path.join(process.cwd(), "prisma", "seed-data");
/** Sama dengan batas bawaan Better Auth (minPasswordLength, maxPasswordLength). */
const PANJANG_SANDI = { min: 8, maks: 128 };

type Tx = Prisma.TransactionClient;

/** Opsi transaksi seed: sama dengan Panel Admin, agar baris terkunci terbaca segar. */
const OPSI_TRANSAKSI = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 60_000 };

/**
 * Mengunci semua baris pegawai, sama seperti Panel Admin
 * (src/lib/data/aksi-admin-server.ts), agar seed dan admin yang menyimpan
 * bersamaan tidak saling menimpa.
 */
async function kunciPegawai(tx: Tx) {
  await tx.$queryRaw`SELECT id FROM pegawai ORDER BY id FOR UPDATE`;
}

/** Dipanggil di akhir transaksi: melempar galat (membatalkan semua) bila batas dilanggar. */
async function periksaBatas(tx: Tx) {
  const pegawai = await tx.pegawai.findMany({ select: { nama: true, role: true, admin: true, aktif: true } });
  const galat = periksaHasilSeed(pegawai);
  if (galat.length > 0) {
    throw new Error(
      `Seed dibatalkan, tidak ada data yang diubah. Hasil akhirnya ${galat.join(" ")}\n` +
        "Sesuaikan prisma/seed-data/pegawai.csv atau lepas penunjukannya dulu di Panel Admin.",
    );
  }
}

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

/** Mode bawaan: hanya menambah data yang belum ada. */
async function tambahDataAwal(data: DataAwal) {
  const hitung = await prisma.$transaction(
    async (tx) => {
      await kunciPegawai(tx);
      const ref = {
        tim: (await tx.tim.createMany({ data: data.tim, skipDuplicates: true })).count,
        kegiatan: (await tx.kegiatan.createMany({ data: data.kegiatan, skipDuplicates: true })).count,
        tujuan: (await tx.tujuan.createMany({ data: data.tujuan, skipDuplicates: true })).count,
      };
      const libur = await tx.hariLibur.createMany({
        data: data.hariLibur.map((h) => ({ ...h, tanggal: keTanggalDb(h.tanggal) })),
        skipDuplicates: true,
      });
      const batas = await tx.batasWaktu.createMany({ data: data.batasWaktu, skipDuplicates: true });
      // Hak akses diatur di Panel Admin; seed hanya mengisi matriks awal.
      const hak =
        (await tx.hakAksesMenu.count()) === 0
          ? (await tx.hakAksesMenu.createMany({ data: data.hakAkses })).count
          : 0;

      const timId = new Map((await tx.tim.findMany()).map((t) => [t.nama, t.id]));
      const ada = new Set((await tx.pegawai.findMany({ select: { nama: true } })).map((p) => p.nama.toLowerCase()));
      const baru = data.pegawai.filter((p) => !ada.has(p.nama.toLowerCase()));
      for (const p of baru) {
        await tx.pegawai.create({
          data: {
            nama: p.nama,
            jabatan: p.jabatan,
            role: p.role,
            timId: p.tim ? timId.get(p.tim)! : null,
            admin: p.admin,
            aktif: p.aktif,
          },
        });
      }
      // Penunjukan hanya untuk pegawai yang baru dibuat, dan hanya bila
      // jabatannya masih kosong; penunjukan dari Panel Admin tidak diganti.
      let tunjuk = 0;
      for (const p of baru.filter((x) => x.penunjukan)) {
        const terisi = await tx.penunjukanPejabat.findUnique({ where: { jabatan: p.penunjukan! } });
        if (terisi) continue;
        const { id } = await tx.pegawai.findUniqueOrThrow({ where: { nama: p.nama }, select: { id: true } });
        await tx.penunjukanPejabat.create({ data: { jabatan: p.penunjukan!, pegawaiId: id } });
        tunjuk++;
      }
      await periksaBatas(tx);
      return { ...ref, libur: libur.count, batas: batas.count, hak, pegawai: baru.length, tunjuk };
    },
    OPSI_TRANSAKSI,
  );

  console.log(
    `- Ditambahkan: ${hitung.tim} tim, ${hitung.kegiatan} kegiatan, ${hitung.tujuan} tujuan, ${hitung.libur} hari libur, ${hitung.batas} batas waktu, ${hitung.hak} hak akses menu.`,
  );
  console.log(
    `- Pegawai: ${hitung.pegawai} baru, ${data.pegawai.length - hitung.pegawai} sudah ada (tidak diubah), ${hitung.tunjuk} penunjukan baru.`,
  );
  if (hitung.hak === 0) console.log("  Hak akses menu sudah terisi, tidak diubah (atur di Panel Admin).");
}

/** `--timpa`: isi tabel disamakan dengan CSV. */
async function timpaDataAwal(data: DataAwal) {
  await prisma.$transaction(
    async (tx) => {
      await kunciPegawai(tx);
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
      await periksaBatas(tx);
    },
    OPSI_TRANSAKSI,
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
  const timpa = process.argv.includes("--timpa");
  console.log(
    timpa
      ? "Menjalankan seed data awal (--timpa: data lama disamakan dengan CSV)..."
      : "Menjalankan seed data awal (hanya menambah data yang belum ada)...",
  );
  const data = bacaDataAwal();
  // Bila ada akun yang perlu dibuat, pastikan kata sandi awal sudah diisi
  // sebelum apa pun ditulis.
  const username = data.pegawai.flatMap((p) => (p.username ? [p.username] : []));
  const sudahAda = await prisma.user.count({ where: { username: { in: username } } });
  if (sudahAda < username.length) kataSandiAwal();
  await (timpa ? timpaDataAwal(data) : tambahDataAwal(data));
  await simpanAkun(data);
  console.log("Seed selesai.");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
