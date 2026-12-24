# ARUNA

Akselerasi Realtime dan Tracking Utama Administrasi: aplikasi BPS Kabupaten Sorong Selatan untuk melacak serah terima dan pemeriksaan SPJ perjalanan dinas.

Repositori ini di **tahap tampilan dengan data dummy**. Seluruh layar ARUNA (Dashboard, Daftar Pengajuan Berkas, detail berkas, Serah Terima, Lacak SPJ, Panel Admin) sudah bisa dicoba dengan data contoh di sisi klien, agar alur dan layar bisa disetujui sebelum skema database dan backend dikerjakan. Tema dan tata letak memakai adaptasi template VisActor (lihat [Kredit](#kredit)). Referensi proses bisnis: alur dengan PPSPM (issue #11), menggantikan alur prototype ARUNA v2 (issue #5).

## Stack

| Kebutuhan | Paket |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, Cache Components) |
| Database | MySQL atau MariaDB |
| ORM | Prisma 7 dengan adapter `@prisma/adapter-mariadb` |
| Autentikasi | Better Auth (adapter Prisma, plugin username) |
| Styling dan komponen | Tailwind CSS 4 dan shadcn/ui (Base UI) |
| Mode gelap | next-themes |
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

Akun Better Auth hanya untuk masuk. **Role untuk tampilan diambil dari pratinjau role**: pilihan pengguna dummy di bilah atas (Harry sebagai PPSPM, Wahyu sebagai PPK, Ikhsan sebagai Bendahara, Dewi sebagai Kasubbag Umum, Cynthia, Cahyani, Adi, Ailsa). Ailsa (Pelaksana, Tim Sosial) ditunjuk sebagai Administrator awal dan menjadi pilihan bawaan. Pilihan ini hanya muncul di `npm run dev`; di build produksi bisa dinyalakan untuk review dengan `NEXT_PUBLIC_PRATINJAU_ROLE=true`, dan tanpa itu tampilan memakai Ailsa. Data dummy (55 berkas, setiap status punya contoh) dan pilihan pratinjau kembali ke awal setiap halaman dimuat ulang.

## Alur berkas

Tim Administrasi adalah pengguna ber-role Pengelola keuangan atau Kasubbag Umum. PPK, PPSPM, dan Bendahara adalah penunjukan.

| Status | Posisi | Tombol berikutnya (siapa) |
|---|---|---|
| Diterima | Tim Administrasi | Mulai periksa kelengkapan (Tim Administrasi) |
| Diperiksa | Tim Administrasi | Lengkap, teruskan ke PPK / Kembalikan ke pelaksana (Tim Administrasi, sesuai checklist kelengkapan) |
| Dikembalikan | Pelaksana | Terima serah ulang (Tim Administrasi) |
| Diserahkan ulang | Tim Administrasi | Mulai periksa kelengkapan (Tim Administrasi) |
| Diteruskan ke PPK | PPK, belum diterima | Terima dan mulai periksa (PPK) |
| Diperiksa PPK | PPK | Sesuai, teruskan ke PPSPM / Kembalikan ke pelaksana (PPK, sesuai checklist PPK) |
| Diteruskan ke PPSPM | PPSPM, belum diterima | Terima berkas (PPSPM) |
| Penerbitan SPM | PPSPM | SPM terbit, teruskan ke Bendahara / Kembalikan ke pelaksana dengan catatan wajib (PPSPM) |
| Diteruskan ke Bendahara | Bendahara, belum diterima | Terima dan proses pembayaran (Bendahara) |
| Proses Pembayaran | Bendahara | Nyatakan selesai (Bendahara) |
| Selesai | Selesai | |

- Berkas bisa dikembalikan dari tiga tahap: pemeriksaan kelengkapan, PPK, dan PPSPM. Bendahara tidak mengembalikan berkas. Serah ulang selalu mulai lagi dari pemeriksaan kelengkapan, lalu PPK, lalu PPSPM.
- Saat serah ulang diterima, butir kelengkapan "Tidak ada" dan butir PPK "Perlu perbaikan" dikosongkan; catatan PPK lama tampil sebagai "Catatan sebelumnya", dan catatan PPSPM terakhir tampil di atas checklist PPK.
- Batas per tahap (`BATAS_TAHAP` di `src/lib/alur/tahap.ts`): Tim Administrasi 2, PPK 5, PPSPM 2, Bendahara 5, pelaksana (perbaikan) 3 hari kerja, dihitung sejak berkas masuk tahap itu. Melebihi batas masuk "Perlu perhatian".

## Halaman

| Path | Akses | Isi |
|---|---|---|
| `/` | Publik | Beranda dan tautan |
| `/login` | Publik | Login dengan username dan kata sandi |
| `/dashboard` | Menu Dashboard | 4 kartu KPI berwarna, jumlah berkas perlu ditindaklanjuti, 5 berkas paling lama tertahan ("Lihat lebih" ke daftar tersaring) sejajar dengan berkas per status (11 status), lama proses per tahap, kekurangan tersering, progres per kegiatan |
| `/register` | Menu Daftar Pengajuan Berkas | Tabel berhalaman (10 sampai 50 per halaman, semua kolom bisa diurutkan) dengan cari, filter status dan kegiatan, "hanya yang melewati batas", dan "perlu perhatian". Kartu di ponsel memakai halaman yang sama |
| `/berkas/[id]` | Menu Daftar Pengajuan Berkas | Detail berkas: indikator 5 langkah, tombol aksi sesuai pengguna, checklist kelengkapan dan PPK, catatan PPSPM, catatan pengendalian, riwayat |
| `/serah-terima/baru` | Menu Serah Terima | Form data berkas, hitung batas pemasukan dan kepatuhan. Setelah disimpan, detail berkas terbuka untuk memeriksa kelengkapan |
| `/lacak` | Semua role | Kartu SPJ ringkas menurut role (pelaksana, PJ kegiatan, role lain, Administrator); rincian dan tahapan di modal |
| `/admin/pengguna` | Administrator (Panel Admin) | Daftar pengguna (tambah lewat modal), penunjukan PPK, PPSPM, Bendahara (tiga orang berbeda), dan Administrator (maks. 2), matriks hak akses menu |
| `/admin` | | Dialihkan ke `/admin/pengguna` |
| `/uji` | Administrator | Bukti setiap dependency. Tidak ada di sidebar, hanya lewat URL. Dihapus di issue backend |

Semua halaman di atas wajib login. Halaman yang dibuka tanpa hak menu menampilkan "Akses ditolak".

Pendaftaran mandiri dan login lewat email dimatikan. Akun baru dibuat oleh admin. Untuk sekarang caranya lewat seed.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm test` | Unit test (hari kerja, helper alur, perpindahan status, hitungan dashboard, penomoran halaman) |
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
  lib/alur/          tipe data (kontrak backend) dan helper alur murni: status, checklist,
                     waktu, batas dan lama per tahap (tahap.ts), aksi yang boleh, hak akses, KPI, lacak
  lib/data/          lapisan data: dummy.ts (data contoh), kueri.ts (baca), aksi.ts (ubah)
  lib/validasi/      skema Zod bersama form dan aksi
  lib/format.ts      format angka, persen, tanggal, dan waktu WIT (id-ID)
  lib/halaman.ts     penomoran halaman tabel
  config/navigasi.ts kelompok dan urutan menu sidebar, judul halaman
  app/(aplikasi)/    halaman wajib login, di dalam app shell (sidebar, bilah atas, footer)
  app/apple-icon.png ikon layar utama iPhone/iPad (favicon ada di public/)
  app/(aplikasi)/uji/ halaman uji dependency
  components/aplikasi/ app shell (logo, menu, profil, Powered by VisActor, footer), penyedia data dummy,
                     pratinjau role, penjaga akses
  components/alur/   komponen bersama: lencana status, checklist, linimasa, indikator langkah
  components/blok/   blok dashboard: metrik, daftar batang, grafik batang, setengah donat, progres, rentang tanggal
  components/ui/     komponen shadcn/ui
public/brand/        logo dan ikon ARUNA untuk mode terang dan gelap, favicon terang/gelap
public/favicon.ico   favicon cadangan (16, 32, 48) untuk peramban lama
```

## Catatan teknis

- **Pengecekan login dua lapis.** `src/proxy.ts` hanya melihat ada tidaknya cookie sesi agar redirect cepat. Validasi sesi dan peran yang sebenarnya dilakukan di server lewat `src/lib/sesi.ts`, di setiap halaman dan server action.
- **Cache Components aktif.** Bagian halaman yang membaca sesi atau database dibungkus `<Suspense>`. Dokumentasi Next.js yang sesuai versi terpasang ada di `node_modules/next/dist/docs/`.
- **Tabel Better Auth** dibuat dengan `npx auth generate --config src/lib/auth.ts --output prisma/schema.prisma`. Setelah itu jalankan `npm run db:migrate`.
- **Setelah mengubah `schema.prisma`**, jalankan `npm run db:migrate`, lalu `npx prisma generate` bila client belum ikut diperbarui. Prisma 7 tidak selalu membuat ulang client secara otomatis.
- **App shell.** Halaman wajib login diletakkan di `src/app/(aplikasi)/`. Layout-nya hanya menampilkan data sesi; layout tidak dirender ulang saat berpindah halaman, jadi tiap halaman tetap memanggil `wajibLogin` / `punyaPeran`. Path halaman baru juga perlu ditambahkan ke `matcher` di `src/proxy.ts` dan ke `src/config/navigasi.ts`. Menu sidebar dibagi dalam kelompok (`KELOMPOK_MENU`) dengan urutan tetap; garis pemisah hanya muncul di antara kelompok yang berisi.
- **Logo.** Logo ARUNA di `public/brand/` (640 × 136, terang dan gelap) dan ikonnya (256px) dipotong dari aset Kasubbag Umum. Favicon mengikuti tema peramban, bukan tombol tema aplikasi: `metadata.icons` di `src/app/layout.tsx` mendaftarkan `favicon-terang.png` dan `favicon-gelap.png` dengan `media`. `public/favicon.ico` cadangan untuk peramban lama.
- **PPK, PPSPM, dan Bendahara adalah penunjukan** (`Pengguna.ppk`, `.ppspm`, `.bendahara`), masing-masing satu orang dari role Pengelola keuangan, dan harus tiga orang berbeda (`JABATAN` di `src/lib/alur/akses.ts`). Mengubah role orangnya dari Pengelola keuangan mencabut penunjukannya. Ketiganya boleh merangkap Administrator.
- **Administrator adalah penunjukan, bukan role.** Seperti PPK, PPSPM, dan Bendahara, `Pengguna.admin` ditandai lewat Penunjukan Pejabat (paling banyak 2 orang, `BATAS_ADMIN`). Pegawai yang ditunjuk tetap memakai role dan timnya, tetap pelaksana, dan mendapat menu Administrator di atas menu role asalnya (`menuDiizinkan` di `src/lib/alur/akses.ts`). Admin tidak bisa melepas dirinya sendiri.
- **Tema.** Semua warna lewat token di `src/app/globals.css` (termasuk `--sidebar*`, `--chart-1` sampai `--chart-5`, dan `--success`), jangan memakai kelas warna langsung seperti `slate-*`. Grafik Recharts memakai `var(--chart-n)` dan tooltip `TooltipGrafik` agar ikut mode gelap.
- **Lapisan data tahap tampilan.** Halaman membaca lewat `src/lib/data/kueri.ts` dan mengubah data lewat `jalankanAksi` di `src/lib/data/aksi.ts`. Keduanya fungsi murni atas `DataAruna` yang disimpan `PenyediaDataAruna` di klien. `jalankanAksi` sudah memeriksa hak (Tim Administrasi, PPK, PPSPM, Bendahara, Kasubbag, admin) seperti yang nanti dilakukan server action, termasuk batas dua Administrator; di backend isinya diganti Prisma dan server action dengan tipe yang sama.
- **Hari kerja dihitung dengan tanggal WIT** (`src/lib/alur/waktu.ts`) agar hasilnya sama di server dan peramban.
- **Warna status per tahap**, bukan per status: Tim Administrasi `--status-diterima`, PPK `--status-diperiksa`, PPSPM `--status-ppspm`, Bendahara `--status-bayar`; Diserahkan ulang, Dikembalikan, dan Selesai punya token sendiri. Pemetaan kode ke token ada di `src/components/alur/lencana-status.tsx` (`warnaStatus`). `--status-lengkap` dipakai kartu persentase dan checklist.
- **Blok "Lama proses per tahap"** (`lamaProsesPerTahap` di `src/lib/alur/tahap.ts`, komponen `dashboard/lama-proses-tahap.tsx`) sengaja terpisah karena masih dievaluasi Kasubbag Umum dan Kepala BPS.
- **Daftar hari libur** di `src/lib/hari-kerja.ts` bersifat sementara dan baru berisi libur bertanggal tetap. Nanti diganti tabel hari libur di database.

## Belum dikerjakan

Backend: skema Prisma dan migrasi, peran dan akun Better Auth dari Panel Admin, server action untuk semua aksi, hari libur dan ambang di tabel, mengganti isi `src/lib/data/` ke database, lalu menghapus pratinjau role, `/uji`, dan tabel `Contoh`. Sesudahnya: pengingat cron, menu "Perlu tindakan saya", dan identitas visual resmi BPS.

## Kredit

Tema, tata letak app shell, dan gaya blok dashboard diadaptasi dari [visactor-next-template](https://github.com/mengxi-ream/visactor-next-template) (commit `036af8b`) karya MengXi. Kodenya ditulis ulang untuk Next.js 16, Tailwind CSS 4, Base UI, dan Recharts. Lisensi template:

```
MIT License

Copyright (c) 2024 MengXi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
