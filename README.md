# ARUNA

Akselerasi Realtime dan Tracking Utama Administrasi: aplikasi BPS Kabupaten Sorong Selatan untuk melacak serah terima dan pemeriksaan SPJ perjalanan dinas.

Repositori ini masih di **tahap fondasi**. Isinya kerangka proyek dan bukti bahwa setiap dependency terpasang dengan benar. Tabel database ARUNA, tema, dan fitur bisnis belum dikerjakan.

## Stack

| Kebutuhan | Paket |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, Cache Components) |
| Database | MySQL atau MariaDB |
| ORM | Prisma 7 dengan adapter `@prisma/adapter-mariadb` |
| Autentikasi | Better Auth (adapter Prisma, plugin username) |
| Styling dan komponen | Tailwind CSS 4 dan shadcn/ui |
| Form dan validasi | React Hook Form dan Zod |
| Tabel data | TanStack Table 9 |
| Grafik | Recharts |
| Tanggal dan hari kerja | date-fns |
| Unit test | Vitest |

## Prasyarat

- **Node.js 22.12 atau lebih baru.** Next.js 16 dan Prisma 7 tidak jalan di Node 18. Cek dengan `node -v`.
- **MySQL 8 atau MariaDB 10.4+** yang sedang berjalan. MariaDB bawaan XAMPP bisa dipakai.
- Satu database kosong, misalnya:

  ```sql
  CREATE DATABASE aruna CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  ```

  Pengguna database perlu hak membuat database agar `prisma migrate dev` bisa memakai shadow database. Di server produksi pakai `npm run db:deploy`, yang tidak butuh hak itu.

## Memasang dari nol

```bash
# 1. Pasang dependency. Prisma Client otomatis dibuat lewat postinstall.
npm install

# 2. Siapkan .env
cp .env.example .env
#    lalu isi DATABASE_URL, BETTER_AUTH_SECRET, dan BETTER_AUTH_URL

# 3. Buat tabel di database
npm run db:migrate      # pengembangan
# atau: npm run db:deploy  (server produksi, hanya menerapkan migrasi yang ada)

# 4. Isi data dummy dan akun uji
npm run db:seed

# 5. Jalankan aplikasi
npm run dev
```

Buka http://localhost:3000.

### Isi `.env`

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:PORT/NAMA_DATABASE`. Contoh XAMPP tanpa kata sandi: `mysql://root:@localhost:3306/aruna` |
| `BETTER_AUTH_SECRET` | String acak minimal 32 karakter. Buat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `BETTER_AUTH_URL` | URL dasar aplikasi, misalnya `http://localhost:3000`. Harus sama dengan alamat yang dibuka di browser, termasuk port. Kalau berbeda, Better Auth menolak permintaan seperti logout (403) |

## Akun uji

Dibuat oleh `npm run db:seed`. Hanya untuk pengembangan.

| Username | Kata sandi | Peran |
|---|---|---|
| `admin` | `admin12345` | admin |
| `pengguna` | `pengguna12345` | user |

Seed bisa dijalankan berulang. Data dummy diganti baru, sedangkan akun yang sudah ada dilewati.

## Halaman

| Path | Akses | Isi |
|---|---|---|
| `/` | Publik | Beranda dan tautan |
| `/login` | Publik | Login dengan username dan kata sandi |
| `/dashboard` | Wajib login | Info pengguna dan sesi |
| `/admin` | Wajib login, peran `admin` | Contoh pembatasan peran. Peran lain melihat "Akses ditolak" |
| `/uji` | Wajib login | Bukti setiap dependency: data Prisma, TanStack Table (cari dan urut), form React Hook Form + Zod, grafik Recharts, dan kalkulator hari kerja date-fns |

Pendaftaran mandiri dan login lewat email dimatikan. Akun baru dibuat oleh admin. Untuk sekarang caranya lewat seed.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm test` | Unit test (fungsi hari kerja) |
| `npm run db:migrate` | Buat dan terapkan migrasi (pengembangan) |
| `npm run db:deploy` | Terapkan migrasi yang ada (produksi) |
| `npm run db:seed` | Isi data dummy dan akun uji |
| `npm run pengingat` | Jalankan script pengingat harian secara manual |

## Pengingat terjadwal

`scripts/pengingat.ts` adalah kerangka pengingat harian. Saat ini script hanya mencatat bahwa ia berjalan, ke konsol dan ke `logs/pengingat.log`. Pada hari libur (lihat daftar di `src/lib/hari-kerja.ts`) script melewati pengingat.

Contoh cron Linux, setiap Senin sampai Jumat pukul 08.00:

```cron
0 8 * * 1-5  cd /path/ke/aruna && npm run pengingat >> logs/cron.log 2>&1
```

Di Windows pakai Task Scheduler dengan perintah `npm run pengingat` dan folder kerja diarahkan ke folder proyek.

## Struktur penting

```
prisma/
  schema.prisma      tabel dummy Contoh + tabel bawaan Better Auth
  migrations/        riwayat migrasi
  seed.ts            data dummy dan akun uji
scripts/pengingat.ts kerangka pengingat harian
src/
  proxy.ts           pengecekan cepat cookie sesi untuk halaman terlindungi
  lib/auth.ts        konfigurasi Better Auth
  lib/sesi.ts        pengecekan sesi dan peran di server
  lib/peran.ts       daftar peran sementara (admin, user)
  lib/hari-kerja.ts  tambah dan selisih hari kerja, daftar libur sementara
  lib/validasi/      skema Zod bersama klien dan server
  app/uji/           halaman uji dependency
  components/ui/     komponen shadcn/ui
```

## Catatan teknis

- **Pengecekan login dua lapis.** `src/proxy.ts` hanya melihat ada tidaknya cookie sesi agar redirect cepat. Validasi sesi dan peran yang sebenarnya dilakukan di server lewat `src/lib/sesi.ts`, di setiap halaman dan server action.
- **Cache Components aktif.** Bagian halaman yang membaca sesi atau database dibungkus `<Suspense>`. Dokumentasi Next.js yang sesuai versi terpasang ada di `node_modules/next/dist/docs/`.
- **Tabel Better Auth** dibuat dengan `npx auth generate --config src/lib/auth.ts --output prisma/schema.prisma`. Setelah itu jalankan `npm run db:migrate`.
- **Setelah mengubah `schema.prisma`**, jalankan `npm run db:migrate`, lalu `npx prisma generate` bila client belum ikut diperbarui. Prisma 7 tidak selalu membuat ulang client secara otomatis.
- **Daftar hari libur** di `src/lib/hari-kerja.ts` bersifat sementara dan baru berisi libur bertanggal tetap. Nanti diganti tabel hari libur di database.

## Belum dikerjakan

Rancangan tabel ARUNA, tema dan identitas visual, daftar peran final, dan fitur bisnis (serah terima, pemeriksaan PPK, register, lacak SPJ, dashboard, panel admin, menu "Perlu tindakan saya"). Tabel dummy `contoh` dihapus setelah skema final siap.
