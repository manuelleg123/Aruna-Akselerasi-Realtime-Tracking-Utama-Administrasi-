import "dotenv/config";
import { auth } from "@/lib/auth";
import type { Peran } from "@/lib/peran";
import { prisma } from "@/lib/prisma";

// Akun uji untuk pengembangan. Jangan dipakai di server produksi.
const AKUN_UJI: {
  username: string;
  nama: string;
  password: string;
  role: Peran;
}[] = [
  { username: "admin", nama: "Admin Uji", password: "admin12345", role: "admin" },
  { username: "pengguna", nama: "Pengguna Uji", password: "pengguna12345", role: "user" },
];

const NAMA_CONTOH = [
  "Perjalanan dinas Teminabuan",
  "Pendataan Kokoda",
  "Supervisi Inanwatan",
  "Monitoring Seremuk",
  "Pelatihan petugas Moswaren",
  "Rapat koordinasi Sorong",
  "Pendataan Wayer",
  "Supervisi Saifi",
  "Monitoring Konda",
  "Pendataan Kais",
];

/** Tanggal (tanpa jam) N hari sebelum hari ini, disimpan sebagai UTC tengah malam. */
function hariLalu(n: number): Date {
  const sekarang = new Date();
  return new Date(
    Date.UTC(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() - n),
  );
}

async function seedContoh() {
  await prisma.contoh.deleteMany();
  await prisma.contoh.createMany({
    data: NAMA_CONTOH.map((nama, i) => ({ nama, tanggal: hariLalu(i * 3) })),
  });
  console.log(`- ${NAMA_CONTOH.length} baris data dummy dibuat di tabel contoh.`);
}

async function seedAkun() {
  const ctx = await auth.$context;
  for (const akun of AKUN_UJI) {
    const ada = await prisma.user.findUnique({ where: { username: akun.username } });
    if (ada) {
      console.log(`- Akun "${akun.username}" sudah ada, dilewati.`);
      continue;
    }
    // Pendaftaran mandiri dimatikan, jadi akun dibuat lewat internal adapter
    // Better Auth: data pengguna plus akun "credential" berisi hash kata sandi.
    const user = await ctx.internalAdapter.createUser(
      {
        name: akun.nama,
        // Email wajib di skema Better Auth; dipakai alamat lokal sebagai pengisi.
        email: `${akun.username}@aruna.local`,
        username: akun.username,
        displayUsername: akun.username,
        role: akun.role,
      },
      { method: "seed" },
    );
    await ctx.internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: await ctx.password.hash(akun.password),
    });
    console.log(`- Akun "${akun.username}" (${akun.role}) dibuat.`);
  }
}

async function main() {
  console.log("Menjalankan seed...");
  await seedContoh();
  await seedAkun();
  console.log("Seed selesai.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
