import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Bukan env(): `prisma generate` saat postinstall harus tetap jalan
    // walaupun .env belum dibuat.
    url: process.env.DATABASE_URL,
  },
});
