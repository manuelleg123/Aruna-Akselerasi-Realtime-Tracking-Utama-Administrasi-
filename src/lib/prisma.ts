import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

function buatClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL belum diisi. Salin .env.example menjadi .env.");
  }
  return new PrismaClient({ adapter: new PrismaMariaDb(url) });
}

// Simpan satu instance di globalThis agar hot reload saat dev
// tidak membuat koneksi baru setiap kali file berubah.
const globalUntukPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalUntukPrisma.prisma ?? buatClient();

if (process.env.NODE_ENV !== "production") {
  globalUntukPrisma.prisma = prisma;
}
