import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Zona waktu tetap agar hasil test sama di semua mesin.
    env: { TZ: "Asia/Jayapura" },
  },
});
