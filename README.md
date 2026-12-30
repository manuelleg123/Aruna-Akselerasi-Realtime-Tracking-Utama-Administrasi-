# ARUNA

Akselerasi Realtime dan Tracking Utama Administrasi: aplikasi BPS Kabupaten Sorong Selatan untuk melacak serah terima dan pemeriksaan SPJ perjalanan dinas.

Seluruh layar ARUNA (Dashboard, Daftar Pengajuan Berkas, detail berkas, Serah Terima, Lacak SPJ, Data Referensi, Panel Admin) membaca dan menyimpan datanya di MySQL/MariaDB, termasuk akun dan pengaturan dari Panel Admin (issue backend di `docs/backend/issue.md`, Tahap 1 sampai 6 dan sebagian Tahap 7). Untuk memasang di server kantor, lihat [Pemasangan production](#pemasangan-production). Tema dan tata letak memakai adaptasi template VisActor (lihat [Kredit](#kredit)). Referensi proses bisnis: alur dengan PPSPM (issue #11), menggantikan alur prototype ARUNA v2 (issue #5).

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

# 4. Salin file data awal ke prisma/seed-data/ (dibagikan di luar Git),
#    isi SEED_KATA_SANDI_AWAL di .env, lalu isi data awal dan akun pegawai
npm run db:seed

# 5. (Pengembangan saja, jangan di production) isi 20 berkas dummy
npm run db:seed:demo

# 6. Jalankan aplikasi
npm run dev
```

Buka http://localhost:3000.

### Isi `.env`

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:PORT/NAMA_DATABASE`. Contoh XAMPP tanpa kata sandi: `mysql://root:@localhost:3306/aruna` |
| `BETTER_AUTH_SECRET` | String acak minimal 32 karakter. Buat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `BETTER_AUTH_URL` | URL dasar aplikasi, misalnya `http://localhost:3000`. Harus sama dengan alamat yang dibuka di browser, termasuk port. Kalau berbeda, Better Auth menolak permintaan seperti logout (403) |
| `SEED_KATA_SANDI_AWAL` | Kata sandi awal (8-128 karakter) untuk akun yang dibuat `npm run db:seed`. Pegawai wajib menggantinya saat pertama masuk. Boleh dikosongkan bila semua akun sudah ada |
| `MYSQL_BIN_DIR` | Opsional. Folder program `mysql` dan `mysqldump` untuk backup bila tidak ada di PATH, misalnya `C:/xampp/mysql/bin` |
| `BACKUP_FOLDER`, `BACKUP_SIMPAN_HARI` | Opsional. Folder hasil backup (bawaan `backups/`) dan lama backup disimpan (bawaan 30 hari) |

## Pemasangan production

Langkah untuk server kantor (contoh Linux dengan systemd dan nginx; di Windows padanannya Task Scheduler dan IIS/Caddy). Production **dimulai dari database kosong** dan hanya diisi `db:seed`, tanpa berkas dummy.

**1. Siapkan server.** Node.js 22.12+, MySQL 8 atau MariaDB 10.4+, dan program klien `mysql`/`mysqldump` (paket `mariadb-client` atau `mysql-client`) untuk backup. Aplikasi sebaiknya hanya mendengarkan di `127.0.0.1` di belakang reverse proxy HTTPS.

**2. Buat database dan pengguna khusus ARUNA**, jangan memakai `root`:

```sql
CREATE DATABASE aruna CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aruna'@'localhost' IDENTIFIED BY 'kata-sandi-panjang-acak';
GRANT ALL PRIVILEGES ON aruna.* TO 'aruna'@'localhost';
```

**3. Ambil kode dan pasang dependency.**

```bash
git clone <url-repository> /srv/aruna && cd /srv/aruna
npm ci
```

**4. Isi `.env`** (salin dari `.env.example`), lalu batasi aksesnya dengan `chmod 600 .env`:

- `DATABASE_URL="mysql://aruna:KATA_SANDI@localhost:3306/aruna"`. Karakter khusus di kata sandi ditulis dalam bentuk URL-encoded (`@` menjadi `%40`, `#` menjadi `%23`).
- `BETTER_AUTH_SECRET`: secret baru khusus production, jangan disalin dari laptop pengembang.
- `BETTER_AUTH_URL`: alamat yang dibuka pegawai, misalnya `https://aruna.kantor.example`.
- `SEED_KATA_SANDI_AWAL`: kata sandi sementara untuk akun dari seed. Kosongkan lagi setelah langkah 7.

**5. Siapkan data awal.** Salin file CSV ke `prisma/seed-data/` (dibagikan di luar Git). Pastikan `kegiatan.csv` berisi daftar kegiatan sebenarnya, bukan empat kegiatan contoh (sesudahnya kegiatan dan distrik dikelola dari menu Data Referensi), dan `pegawai.csv` menunjuk Administrator yang benar. Lalu:

```bash
npm run db:deploy   # menerapkan migrasi; tidak menghapus data
npm run db:seed     # data awal, pegawai, dan akun; jangan jalankan db:seed:demo
```

Bila database pengembangan yang dipindahkan ke production, jalankan `npm run db:hapus:demo` dulu agar berkas dummy dan nomornya hilang, sehingga berkas pertama mendapat nomor 001.

**6. Build dan jalankan sebagai layanan.**

```bash
npm run build
```

Contoh `/etc/systemd/system/aruna.service`:

```ini
[Unit]
Description=ARUNA
After=network.target mariadb.service

[Service]
Type=simple
User=aruna
WorkingDirectory=/srv/aruna
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm start -- -H 127.0.0.1 -p 3000
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

`sudo systemctl enable --now aruna`, lalu arahkan reverse proxy HTTPS (nginx, Caddy) ke `http://127.0.0.1:3000`. Alamat publiknya harus sama dengan `BETTER_AUTH_URL`.

**7. Akun pertama.** Administrator masuk dengan `SEED_KATA_SANDI_AWAL` dan langsung diminta mengganti kata sandi. Lalu di Panel Admin, tekan **Reset kata sandi** untuk setiap akun lain, dan berikan kata sandi acak yang tampil satu kali itu ke pegawainya masing-masing. Setelah semua akun direset, kosongkan `SEED_KATA_SANDI_AWAL` di `.env`.

**8. Jadwalkan backup dan pengingat.** Buat dulu folder log, karena cron menulis ke `logs/` sebelum script berjalan dan gagal bila foldernya belum ada:

```bash
mkdir -p /srv/aruna/logs
```

Lalu tambahkan ke crontab pengguna `aruna` (`crontab -e`):

```cron
30 1 * * *   cd /srv/aruna && npm run db:backup >> logs/backup.log 2>&1
0 8 * * 1-5  cd /srv/aruna && npm run pengingat >> logs/cron.log 2>&1
```

Coba pulihkan backup pertama ke database lain (lihat [Backup dan pemulihan](#backup-dan-pemulihan)) sebelum aplikasi dipakai sungguhan.

**Memperbarui aplikasi:**

```bash
cd /srv/aruna
npm run db:backup
git pull
npm ci
npm run db:deploy
npm run build
sudo systemctl restart aruna
```

Jangan menjalankan `db:migrate`, `db:seed:timpa`, `db:seed:demo`, atau `prisma migrate reset` di production. `db:seed` biasa aman dijalankan ulang: hanya menambah data yang belum ada.

## Data awal dan akun

`npm run db:seed` membaca CSV di `prisma/seed-data/`: `tim.csv`, `kegiatan.csv`, `tujuan.csv`, `pegawai.csv`, `hari_libur.csv`, `batas_waktu.csv`, dan `hak_akses_menu.csv`. **Folder ini diabaikan Git** karena berisi nama dan username pegawai; filenya dibagikan di luar repository.

- Semua file diperiksa dulu. Bila ada yang salah, misalnya tidak ada Administrator, lebih dari dua Administrator, penunjukan PPK/PPSPM/Bendahara rangkap atau bukan untuk Pengelola keuangan, atau tim yang tidak dikenal, seed berhenti dengan daftar kesalahan dan tidak menulis apa pun.
- Seed menulis dalam satu transaksi dan memeriksa **hasil akhirnya** sebelum disimpan: bila gabungan CSV dan data dari Panel Admin membuat Administrator lebih dari dua, Pimpinan aktif lebih dari satu, atau tidak ada Administrator aktif, seluruh perubahan dibatalkan dan akun tidak dibuat. Ini berlaku untuk `db:seed` dan `db:seed:timpa`. Selama seed berjalan, baris pegawai dikunci seperti saat Panel Admin menyimpan.
- **Hanya menambah data yang belum ada**, jadi aman dijalankan ulang dan tidak mengubah apa pun yang disimpan dari Panel Admin. Referensi, hari libur, dan batas waktu yang belum ada ditambahkan. Pegawai baru dibuat beserta role, tim, penunjukan, dan Administrator dari CSV; pegawai yang sudah ada tidak diubah. Hak akses menu hanya diisi bila tabelnya masih kosong.
- **`npm run db:seed:timpa`** menyamakan isi tabel dengan CSV: baris yang ada ditimpa, hak akses menu dan penunjukan pejabat mengikuti CSV persis. Perubahan dari Panel Admin untuk pegawai di CSV ikut tertimpa. Pegawai yang tidak ada di CSV tetap tidak disentuh.
- **`db:seed` bisa menambahkan kembali nama lama.** Seed mencocokkan kegiatan dan distrik tujuan menurut nama di `kegiatan.csv` dan `tujuan.csv`. Nama yang sudah diganti di Data Referensi tidak ada lagi di database, jadi `db:seed` berikutnya menambahkannya kembali sebagai data aktif baru, dan data yang dinonaktifkan tetap nonaktif. `db:seed:timpa` juga menyetel ulang status aktif sesuai CSV, sehingga data yang dinonaktifkan dari aplikasi bisa aktif lagi. Setelah mengelola data dari aplikasi, samakan kedua CSV itu dengan isi Data Referensi (atau hapus barisnya) sebelum menjalankan seed lagi.
- Akun dibuat untuk pegawai yang punya username dan belum punya akun. Username adalah bagian email BPS sebelum `@`; tanda hubung diizinkan. Kata sandinya `SEED_KATA_SANDI_AWAL`, dan pegawainya ditandai wajib ganti kata sandi. Kata sandi akun yang sudah ada tidak pernah diubah. **Akun dari seed memakai kata sandi awal yang sama; sebelum dipakai sungguhan, Administrator mereset kata sandi tiap akun dari Panel Admin** agar setiap pegawai mendapat kata sandi acak yang berbeda.

Berkas dummy untuk pengembangan:

| Perintah | Fungsi |
|---|---|
| `npm run db:seed:demo` | Memasukkan 20 berkas dari `berkas_demo.json` (checklist dan riwayat lengkap), dan menyetel `penomoran_berkas`. Berkas yang nomornya sudah ada dilewati. Menolak jalan bila `NODE_ENV=production` |
| `npm run db:hapus:demo` | Menghapus berkas yang nomor surat tugasnya diawali `DUMMY-`, lalu menyetel `penomoran_berkas` ke nomor terakhir yang tersisa |

### Identitas dan hak akses

- **Role, tim, penunjukan, dan Administrator diambil dari tabel `pegawai`** untuk akun yang login (`ambilIdentitas` di `src/lib/sesi.ts`), bukan dari peramban. Menu sidebar mengikuti akun itu dan matriks di tabel `hak_akses_menu`.
- **Setiap halaman memeriksa di server** (`HalamanAplikasi` / `wajibHalaman`): sesi, pegawai aktif, kewajiban ganti kata sandi, lalu hak menu. Tanpa hak menu, isi halaman tidak dirender, juga saat URL diketik langsung; yang tampil kartu "Akses ditolak". **Setiap server action** memanggil `periksaAksi` dengan pemeriksaan yang sama.
- **Pegawai dengan `wajib_ganti_sandi`** (semua akun dari seed) diarahkan ke `/ganti-sandi` dari halaman mana pun sampai kata sandinya diganti, dan server action-nya ditolak. Halaman itu dan tombol keluar tetap bisa dipakai.
- **Pegawai nonaktif, atau akun yang tidak terhubung ke pegawai**, tidak bisa login (ditolak dengan pesan oleh hook sesi di `src/lib/auth.ts`). Bila sesinya masih ada, setiap halaman mengarahkan ke `/akun-ditolak` dan server action ditolak.

Untuk mencoba menu atau data role lain, login dengan akun role itu. Pratinjau role sudah dihapus di Tahap 6.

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

- Catatan pengendalian (tanpa mengubah status) boleh ditulis Kasubbag Umum dan Kepala BPS (keputusan desain nomor 11 issue backend).
- Berkas bisa dikembalikan dari tiga tahap: pemeriksaan kelengkapan, PPK, dan PPSPM. Bendahara tidak mengembalikan berkas. Serah ulang selalu mulai lagi dari pemeriksaan kelengkapan, lalu PPK, lalu PPSPM.
- Saat serah ulang diterima, butir kelengkapan "Tidak ada" dan butir PPK "Perlu perbaikan" dikosongkan; catatan PPK lama tampil sebagai "Catatan sebelumnya", dan catatan PPSPM terakhir tampil di atas checklist PPK.
- Batas per tahap dibaca dari tabel `batas_waktu` (bawaan di `BATAS_WAKTU_BAWAAN`, `src/lib/alur/kalender.ts`): Tim Administrasi 2, PPK 5, PPSPM 2, Bendahara 5, pelaksana (perbaikan) 3 hari kerja, dihitung sejak berkas masuk tahap itu. Melebihi batas masuk "Perlu perhatian". Batas pemasukan (5 hari kerja setelah surat tugas berakhir) dan hari libur juga dari tabel; mengubahnya ikut mengubah angka lama karena keterlambatan dan KPI dihitung saat dibaca.

## Halaman

| Path | Akses | Isi |
|---|---|---|
| `/` | | Tanpa tampilan, hanya mengarahkan: belum login (atau sesi berakhir) ke `/login`; kata sandi awal ke `/ganti-sandi`; pegawai nonaktif ke `/akun-ditolak`; selebihnya ke menu pertama yang boleh dibuka, yaitu `/dashboard`, atau `/lacak` untuk role tanpa Dashboard (Pelaksana, PJ kegiatan) |
| `/login` | Publik | Login dengan username dan kata sandi (tombol mata untuk menampilkan kata sandi), di kartu bergaya latar gradasi biru muda ke oranye muda. "Ingat saya" bawaannya tidak dicentang: sesi berakhir saat peramban ditutup; bila dicentang, sesi bertahan. Setelah masuk, pengguna dibawa dengan muat ulang penuh ke `callbackURL` yang aman, bawaannya `/` (/login dan /ganti-sandi juga diganti `/`). Pengguna yang sesinya masih sah diarahkan ke `/`, kecuali bila membawa `?pesan=`. `?pesan=sandi-diganti` menampilkan pemberitahuan berhasil di atas form; nilai `pesan` lain diabaikan |
| `/dashboard` | Menu Dashboard | 4 kartu KPI berwarna, jumlah berkas perlu ditindaklanjuti, 5 berkas paling lama tertahan ("Lihat lebih" ke daftar tersaring) sejajar dengan berkas per status (11 status), lama proses per tahap, kekurangan tersering, progres per kegiatan |
| `/register` | Menu Daftar Pengajuan Berkas | Tabel berhalaman (10 sampai 50 per halaman, semua kolom bisa diurutkan) dengan cari, filter status dan kegiatan, "hanya yang melewati batas", dan "perlu perhatian". Kartu di ponsel memakai halaman yang sama |
| `/berkas/[id]` | Menu Daftar Pengajuan Berkas | Detail berkas: indikator 5 langkah, tombol aksi sesuai pengguna, checklist kelengkapan dan PPK, catatan PPSPM, catatan pengendalian, riwayat |
| `/serah-terima/baru` | Menu Serah Terima | Form data berkas, hitung batas pemasukan dan kepatuhan. Setelah disimpan, detail berkas terbuka untuk memeriksa kelengkapan |
| `/lacak` | Semua role | Kartu SPJ ringkas menurut role (pelaksana, PJ kegiatan, role lain, Administrator); rincian dan tahapan di modal |
| `/referensi` | Kasubbag Umum dan Administrator (Data Referensi) | Dua tab, Kegiatan dan Distrik Tujuan: daftar dengan pencarian, status aktif, dan jumlah berkas; tambah, ganti nama (dengan konfirmasi jumlah berkas yang ikut berubah), nonaktifkan, dan aktifkan kembali. Tidak ada hapus |
| `/admin/pengguna` | Administrator (Panel Admin) | Daftar pengguna termasuk yang nonaktif (tambah lewat modal dengan username; ubah tim dan role; reset kata sandi; nonaktifkan dan aktifkan lagi), penunjukan PPK, PPSPM, Bendahara (tiga orang berbeda), dan Administrator (maks. 2), matriks hak akses menu |
| `/admin` | | Dialihkan ke `/admin/pengguna` |
| `/ganti-sandi` | Login | Ganti kata sandi wajib: pegawai yang masih memakai kata sandi awal diarahkan ke sini dan hanya bisa keluar lewat tombol Keluar. Ganti kata sandi sukarela memakai modal dari menu profil (form yang sama, halaman di belakangnya tidak berpindah; Batal, tombol silang, atau Esc menutupnya, menekan di luar modal tidak). Bila halaman ini dibuka langsung tanpa kewajiban, tersedia tombol "Kembali ke halaman utama" ke `/`. Setelah berhasil, semua sesi diakhiri dan pengguna dibawa ke `/login` untuk masuk dengan kata sandi baru, lalu kembali ke halaman yang semula dibuka. Bila gagal, tetap di form dengan pesan kesalahannya |
| `/akun-ditolak` | Login | Pesan untuk pegawai nonaktif atau akun tanpa data pegawai, dengan tombol keluar |

Semua halaman di atas, kecuali `/login`, wajib login. Dashboard, Daftar Pengajuan Berkas, dan Lacak SPJ menyegarkan datanya sendiri tiap 60 detik selama tab terlihat. Halaman yang dibuka tanpa hak menu menampilkan "Akses ditolak" dari server, tanpa isi halaman.

Pendaftaran mandiri dan login lewat email dimatikan. Endpoint Better Auth `/update-user` (mengubah nama atau username sendiri) dan `/is-username-available` (menebak username terdaftar) juga dimatikan (`disabledPaths` di `src/lib/auth.ts`). Akun baru dibuat Administrator dari Panel Admin (atau lewat seed untuk data awal).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm test` | Unit test (hari kerja, helper alur, perpindahan status, hitungan dashboard, penomoran halaman, seed, akun, penyegaran, backup) |
| `npm run db:migrate` | Buat dan terapkan migrasi (pengembangan) |
| `npm run db:deploy` | Terapkan migrasi yang ada (produksi) |
| `npm run db:seed` | Tambah data awal, pegawai, dan akun dari `prisma/seed-data/` yang belum ada |
| `npm run db:seed:timpa` | Samakan data awal dengan CSV (menimpa perubahan dari Panel Admin) |
| `npm run db:seed:demo` | Isi 20 berkas dummy (pengembangan saja) |
| `npm run db:hapus:demo` | Hapus berkas dummy dan setel ulang penomoran |
| `npm run pengingat` | Jalankan script pengingat harian secara manual |
| `npm run db:backup` | Backup database ke `backups/aruna-YYYYMMDD-HHmmss.sql.gz` dan hapus backup yang lebih tua dari 30 hari |
| `npm run db:pulihkan -- FILE [--ke NAMA_DATABASE] [--ya]` | Pulihkan backup (lihat [Backup dan pemulihan](#backup-dan-pemulihan)) |

## Pengingat terjadwal

`scripts/pengingat.ts` adalah kerangka pengingat harian. Saat ini script hanya mencatat bahwa ia berjalan, ke konsol dan ke `logs/pengingat.log`. Hari kerja ditentukan dari tanggal WIT dan tabel `hari_libur` (sama dengan hitungan di aplikasi), jadi pada hari libur dan cuti bersama script melewati pengingat walaupun server memakai zona waktu lain. Isi pengingatnya belum dikerjakan.

Contoh cron Linux, setiap Senin sampai Jumat pukul 08.00:

```cron
0 8 * * 1-5  cd /path/ke/aruna && npm run pengingat >> logs/cron.log 2>&1
```

Di Windows pakai Task Scheduler dengan perintah `npm run pengingat` dan folder kerja diarahkan ke folder proyek.

## Backup dan pemulihan

`npm run db:backup` menyimpan seluruh database ke `backups/aruna-YYYYMMDD-HHmmss.sql.gz` (waktu WIT), lalu menghapus backup yang lebih tua dari `BACKUP_SIMPAN_HARI` hari. Backup terbaru selalu disisakan. Jadwalkan sekali sehari (lihat langkah 8 di [Pemasangan production](#pemasangan-production)); di Windows, buat tugas harian di Task Scheduler dengan program `npm`, argumen `run db:backup`, dan folder kerja di folder proyek.

- **Kata sandi database tidak muncul di daftar proses atau log.** Script membaca `DATABASE_URL`, menulis koneksi ke option file sementara yang hanya bisa dibaca pemiliknya, lalu memanggil `mysqldump --defaults-extra-file=...`. Option file selalu dihapus sesudahnya, juga bila backup gagal.
- **Backup konsisten tanpa mengunci aplikasi** (`--single-transaction`), jadi pegawai tetap bisa bekerja selama backup.
- **Backup yang gagal tidak menyerupai backup sah.** File ditulis sebagai `.partial`, diperiksa utuh (gzip terbaca dan ada penanda akhir mysqldump), baru diganti nama. Bila gagal, script keluar dengan kode 1 dan pesan `Backup GAGAL` di log.
- **Folder `backups/` dan file `*.sql.gz` diabaikan Git.** Isinya data pegawai dan hash kata sandi. Simpan salinannya juga di luar server (disk lain atau penyimpanan kantor), karena backup yang hanya ada di server ikut hilang bila server rusak.

**Memulihkan.** Selalu coba dulu ke database lain, periksa isinya, baru pulihkan ke database utama bila memang perlu. Pengguna `aruna` dari langkah 2 hanya punya hak atas database `aruna`, jadi beri dulu hak atas database percobaan (sekali saja, sebagai `root`). Tanpa ini pemulihan percobaan ditolak:

```sql
GRANT ALL PRIVILEGES ON aruna_pulih.* TO 'aruna'@'localhost';
```

```bash
# 1. Pulihkan ke database percobaan (dibuat otomatis bila belum ada)
npm run db:pulihkan -- backups/aruna-20270105-013000.sql.gz --ke aruna_pulih

# 2. Bila isinya benar dan database utama memang harus diganti:
sudo systemctl stop aruna
npm run db:backup     # simpan keadaan sekarang dulu, untuk berjaga-jaga
npm run db:pulihkan -- backups/aruna-20270105-013000.sql.gz --ya
sudo systemctl start aruna
```

Tanpa `--ke`, tujuannya database di `DATABASE_URL`. Database tujuan yang sudah berisi tabel hanya ditimpa dengan `--ya`. File yang rusak atau terpotong ditolak sebelum database diubah. Setelah selesai, script menampilkan jumlah pegawai, berkas, riwayat, dan migrasi di database tujuan. Backup memuat tabel `_prisma_migrations`, jadi setelah dipulihkan cukup jalankan `npm run db:deploy` bila kodenya lebih baru dari backup.

## Struktur penting

```
prisma/
  schema.prisma      tabel ARUNA (ERD di docs/backend/issue.md) dan tabel Better Auth
  migrations/        riwayat migrasi
  seed.ts            data awal dan akun pegawai dari seed-data/ (db:seed)
  seed-demo.ts       berkas dummy (db:seed:demo); hapus-demo.ts menghapusnya (db:hapus:demo)
  seed/              pengurai CSV, pemeriksaan data awal, pemetaan berkas demo, beserta test
  seed-data/         CSV data awal dan berkas_demo.json, diabaikan Git
scripts/
  pengingat.ts       kerangka pengingat harian
  backup-db.ts       backup harian (db:backup); pulihkan-db.ts memulihkannya (db:pulihkan)
  backup/            koneksi dan option file sementara untuk mysql/mysqldump, beserta test
src/
  proxy.ts           pengecekan cepat cookie sesi untuk halaman terlindungi
  lib/auth.ts        konfigurasi Better Auth
  lib/sesi.ts        identitas akun login dan penjaga halaman/server action di server
  lib/username.ts    aturan username (tanda hubung diizinkan)
  lib/nomor-berkas.ts format dan urai nomor SPJ-YY-NNN
  lib/tujuan-aman.ts tujuan callbackURL yang aman (bukan open redirect) dan tujuan setelah masuk;
                     pesan-login.ts teks pemberitahuan di /login; keluar.ts logout (galat dilempar atau { error }),
                     lalu muat ulang penuh
  lib/hari-kerja.ts  tambah dan selisih hari kerja (daftar libur sementara hanya bawaan untuk test);
                     hari-kerja-wit.ts menentukan hari kerja dari tanggal WIT (dipakai pengingat)
  lib/penyegaran.ts  penyegaran berkala tiap 60 detik selama tab terlihat
  lib/alur/          tipe data (kontrak backend) dan helper alur murni: status, checklist,
                     waktu, batas dan lama per tahap (tahap.ts), aksi yang boleh, hak akses, KPI, lacak
  lib/data/          lapisan data: basis-data.ts (baca dari database, dibatasi menurut akun), pemeta.ts
                     (baris database ke Berkas dan Kalender), kueri.ts (hitungan murni atas data yang
                     sudah dimuat), aksi.ts (aturan perubahan, dipanggil server action), aksi-server.ts
                     (server action berkas), aksi-admin-server.ts (server action Panel Admin),
                     aksi-referensi-server.ts dan aturan-referensi.ts (Data Referensi), beda-berkas.ts
                     dan beda-admin.ts (perubahan yang disimpan), aturan-akun.ts (reset dan nonaktif), dummy.ts (hanya untuk test,
                     dilarang diimpor kode aplikasi oleh ESLint),
                     identitas.ts (pemetaan pegawai ke Pengguna, keputusan akses)
  lib/validasi/      skema Zod bersama form dan aksi
  lib/format.ts      format angka, persen, tanggal, dan waktu WIT (id-ID)
  lib/halaman.ts     penomoran halaman tabel
  config/navigasi.ts kelompok dan urutan menu sidebar, judul halaman
  app/(aplikasi)/    halaman wajib login, di dalam app shell (sidebar, bilah atas, footer)
  app/apple-icon.png ikon layar utama iPhone/iPad (favicon ada di public/)
  app/ganti-sandi/   ganti kata sandi (di luar app shell)
  app/api/sehat/     cek ringan bahwa server terjangkau, untuk penyegaran berkala
  app/akun-ditolak/  pesan akun nonaktif (di luar app shell)
  components/aplikasi/ app shell (logo, menu, profil, Powered by VisActor, footer), penyedia data (identitas dan data halaman dari server), aksi-berkas.ts (pemanggil server action),
                     penyegaran-berkala.tsx, kartu akses ditolak
  components/alur/   komponen bersama: lencana status, checklist, linimasa, indikator langkah
  components/blok/   blok dashboard: metrik, daftar batang, grafik batang, setengah donat, progres, rentang tanggal
  components/ui/     komponen shadcn/ui
public/brand/        logo dan ikon ARUNA untuk mode terang dan gelap, favicon terang/gelap
public/favicon.ico   favicon cadangan (16, 32, 48) untuk peramban lama
```

## Catatan teknis

- **Pengecekan login dua lapis.** `src/proxy.ts` hanya melihat ada tidaknya cookie sesi agar redirect cepat. Validasi sesi, status pegawai, kewajiban ganti kata sandi, dan hak menu yang sebenarnya dilakukan di server lewat `src/lib/sesi.ts` (`wajibHalaman` untuk halaman, `periksaAksi` untuk server action). Aturan keputusannya fungsi murni di `src/lib/data/identitas.ts`.
- **Pengalihan di dalam stream.** Halaman memakai partial prerender, jadi shell dikirim dulu dengan status 200; pengalihan ke login, `/ganti-sandi`, atau `/akun-ditolak` dari dalam `<Suspense>` dikirim di stream (`NEXT_REDIRECT` dan meta refresh), bukan status 307. Isi halaman tidak ikut terkirim.
- **Cache Components aktif.** Bagian halaman yang membaca sesi atau database dibungkus `<Suspense>`. Dokumentasi Next.js yang sesuai versi terpasang ada di `node_modules/next/dist/docs/`.
- **Tabel Better Auth** dibuat dengan `npx auth generate --config src/lib/auth.ts --output prisma/schema.prisma`. Setelah itu jalankan `npm run db:migrate`.
- **Setelah mengubah `schema.prisma`**, jalankan `npm run db:migrate`, lalu `npx prisma generate` bila client belum ikut diperbarui. Prisma 7 tidak selalu membuat ulang client secara otomatis.
- **App shell.** Halaman wajib login diletakkan di `src/app/(aplikasi)/`. Layout-nya hanya menampilkan data identitas; layout tidak dirender ulang saat berpindah halaman, jadi tiap halaman dibungkus `HalamanAplikasi` (atau memanggil `wajibHalaman`). Identitas untuk sidebar dikirim ke klien sebagai promise dan dibaca di dalam `<Suspense>`. Path halaman baru juga perlu ditambahkan ke `matcher` di `src/proxy.ts` dan ke `src/config/navigasi.ts`. Menu sidebar dibagi dalam kelompok (`KELOMPOK_MENU`) dengan urutan tetap; garis pemisah hanya muncul di antara kelompok yang berisi.
- **Logo.** Logo ARUNA di `public/brand/` (640 × 136, terang dan gelap) dan ikonnya (256px) dipotong dari aset Kasubbag Umum. Favicon mengikuti tema peramban, bukan tombol tema aplikasi: `metadata.icons` di `src/app/layout.tsx` mendaftarkan `favicon-terang.png` dan `favicon-gelap.png` dengan `media`. `public/favicon.ico` cadangan untuk peramban lama.
- **PPK, PPSPM, dan Bendahara adalah penunjukan** (`Pengguna.ppk`, `.ppspm`, `.bendahara`), masing-masing satu orang dari role Pengelola keuangan, dan harus tiga orang berbeda (`JABATAN` di `src/lib/alur/akses.ts`). Mengubah role orangnya dari Pengelola keuangan mencabut penunjukannya. Ketiganya boleh merangkap Administrator.
- **Administrator adalah penunjukan, bukan role.** Seperti PPK, PPSPM, dan Bendahara, `Pengguna.admin` ditandai lewat Penunjukan Pejabat (paling banyak 2 orang, `BATAS_ADMIN`). Pegawai yang ditunjuk tetap memakai role dan timnya, tetap pelaksana, dan mendapat menu Administrator di atas menu role asalnya (`menuDiizinkan` di `src/lib/alur/akses.ts`). Admin tidak bisa melepas dirinya sendiri.
- **Data Referensi** (`/referensi`, sebagian Tahap 7): kegiatan dan distrik tujuan, untuk Kasubbag Umum dan Administrator. Haknya tetap di kode seperti Panel Admin (`bolehKelolaReferensi` di `src/lib/alur/akses.ts`), tidak lewat matriks hak akses atau enum `Menu` di database. Aksinya lewat `jalankanAksiReferensi` (`src/lib/data/aksi-referensi-server.ts`), dengan pola yang sama seperti Panel Admin: hak diperiksa di server, tabel dikunci, data dimuat ulang, aturan dijalankan (`tolakAksiReferensi`), lalu disimpan dalam satu transaksi. Nama dirapikan dan tidak boleh kembar tanpa membedakan huruf besar kecil. Data tidak pernah dihapus, cukup dinonaktifkan. Serah terima baru dengan data nonaktif ditolak di server (`tolakPilihanSerahTerima`), dan barisnya dikunci baca selama serah terima.
- **Tema.** Semua warna lewat token di `src/app/globals.css` (termasuk `--sidebar*`, `--chart-1` sampai `--chart-5`, dan `--success`), jangan memakai kelas warna langsung seperti `slate-*`. Grafik Recharts memakai `var(--chart-n)` dan tooltip `TooltipGrafik` agar ikut mode gelap.
- **Lapisan data.** Setiap halaman membaca dari database di server lewat `src/lib/data/basis-data.ts` dan hanya mengirim data yang boleh dilihat: Dashboard hanya hasil ringkasan yang dihitung di server; Daftar Pengajuan Berkas dan detail semua berkas; Lacak SPJ dibatasi menurut akun (pelaksana miliknya, PJ timnya, role lain dan Administrator semua); Serah Terima daftar pelaksana, kegiatan, dan tujuan yang aktif; Panel Admin pengguna dan matriks hak akses, hanya untuk Administrator. Setiap fungsi baca memeriksa sendiri identitas dan hak menu. Saringan dan penomoran halaman Daftar Pengajuan Berkas tetap di peramban (`src/lib/data/kueri.ts`).
- **Aksi berkas lewat server action** (`jalankanAksiBerkas` di `src/lib/data/aksi-server.ts`): serah terima, 12 tombol perpindahan status, isi checklist, dan catatan pengendalian. Setiap aksi memeriksa sesi, pegawai aktif, wajib ganti kata sandi, dan hak menu, memvalidasi masukan dengan Zod (`src/lib/validasi/aksi-berkas.ts`), lalu di dalam satu transaksi: mengunci baris berkas (`SELECT ... FOR UPDATE`), memuat ulang berkasnya, menjalankan `jalankanAksi`, dan menyimpan status, checklist, serta entri riwayat baru (`bedaBerkas`). Pelaku dan waktu selalu dari sesi dan jam server; kolom `oleh` atau `waktu` dari peramban dibuang. Penolakan membatalkan seluruh transaksi.
- **Berkas yang sudah diubah orang lain.** Tombol perpindahan status mengirim versi berkas yang sedang dilihat (jumlah entri riwayat). Bila versinya sudah berubah, aksi ditolak dengan pesan dan halaman memuat data terbaru, sehingga dua orang yang menekan tombol yang sama hanya menghasilkan satu entri riwayat.
- **Nomor berkas baru** `SPJ-YY-NNN` (`src/lib/nomor-berkas.ts`) memakai tahun menurut WIT dan `penomoran_berkas`, yang dinaikkan secara atomik di transaksi serah terima, jadi serah terima bersamaan mendapat nomor berbeda.
- **Catatan PPK** disimpan sesudah berhenti mengetik (0,8 detik) atau saat isian ditinggalkan. Aksi di halaman detail dijalankan berurutan, dan catatan yang belum tersimpan diantrekan lebih dulu, jadi catatan tidak hilang walaupun tombol pengembalian langsung ditekan.
- **Panel Admin lewat server action** (`jalankanAksiAdmin` di `src/lib/data/aksi-admin-server.ts`): tambah pengguna, ubah role dan tim, penunjukan pejabat dan Administrator, matriks hak akses, reset kata sandi, serta nonaktifkan dan aktifkan lagi. Hak Administrator diperiksa di server, lalu di dalam satu transaksi semua baris pegawai dikunci (`SELECT ... FOR UPDATE`), data dimuat ulang, aturan dijalankan (`jalankanAksi` atau `tolakAksiAkun`), dan perubahannya disimpan (`bedaAdmin`). Dua admin yang menyimpan bersamaan diproses bergantian, jadi batas dua Administrator, satu Pimpinan, dan satu orang per jabatan tetap berlaku.
- **Akun dari Panel Admin.** Username adalah bagian email sebelum `@bps.go.id`. Kata sandi awal dibuat acak di server untuk tiap akun (`src/lib/kata-sandi-awal.ts`), hanya hash-nya yang disimpan, dan teksnya ditampilkan sekali di dialog; pegawainya wajib menggantinya saat pertama masuk. Menambah pengguna dengan nama pegawai yang sudah ada tetapi belum punya akun menghubungkan akun ke pegawai itu. Reset kata sandi dan penonaktifan mengakhiri semua sesi pegawai itu. Admin tidak bisa menonaktifkan dirinya sendiri, dan pejabat serta Administrator harus dilepas penunjukannya dulu. Pengguna nonaktif tetap tampil dan bisa diaktifkan lagi.
- **Tidak ada data di memori peramban.** Semua perubahan lewat server action; sesudahnya data halaman dimuat ulang dari server. Matriks hak akses lengkap hanya dikirim ke Administrator.
- **Penyegaran berkala** (keputusan desain nomor 13): Dashboard, Daftar Pengajuan Berkas, dan Lacak SPJ memanggil `router.refresh()` tiap 60 detik, hanya saat tab terlihat (`src/lib/penyegaran.ts`, `PenyegaranBerkala`). Sebelum menyegarkan, peramban memeriksa `/api/sehat` (jawaban kosong 204, tanpa cache, batas 5 detik). Bila server tidak terjangkau, putaran itu dilewati dan dicoba lagi di putaran berikutnya, jadi halaman yang sedang tampil tidak berganti galat saat jaringan putus. Saat tab kembali terlihat setelah lebih dari 60 detik, data langsung disegarkan. `router.refresh()` hanya mengganti data dari server, jadi pencarian, saringan, halaman tabel, dan modal yang terbuka tetap. Tabel Daftar Pengajuan Berkas kembali ke halaman 1 hanya bila pencarian, saringan, atau urutan diubah (`autoResetPageIndex: false`).
- **Setelah ganti kata sandi.** Pengguna dikeluarkan dari peramban (`authClient.signOut()`), lalu dibawa ke `/login?pesan=sandi-diganti&callbackURL=...` dengan muat ulang penuh (`window.location.replace`, `keluarSetelahGantiSandi` di `src/lib/keluar.ts`). Bila logout gagal, tetap ke `/login`, karena kata sandinya sudah berganti. Sesi baru yang dibuat `revokeOtherSessions` kemudian masih aktif di perangkat itu sampai kedaluwarsa atau sampai pengguna keluar. Tombol tetap nonaktif bertuliskan "Menyimpan..." sampai halaman berpindah. Sebelumnya `router.push(tujuan)` tidak memindahkan halaman, dengan dua penyebab yang terlihat saat direproduksi di Chrome:
  1. Dengan Cache Components, peramban menyimpan halaman tujuan yang pernah dibuka (`<Activity>`) beserta pengalihan lamanya ke `/ganti-sandi?callbackURL=...`. Respons RSC halaman tujuan yang baru sudah bersih, tetapi navigasi di sisi klien memunculkan lagi tampilan lama itu dan pengalihannya, sehingga pengguna kembali ke form.
  2. `revokeOtherSessions` membuat sesi baru, dan Next.js merender ulang halaman di respons server action. `cookies()` sudah memuat cookie baru, tetapi `headers()` masih membawa cookie sesi lama yang sudah dicabut (Next.js hanya menyinkronkan `cookies()`). Render ulang itu mengira sesi berakhir dan mengirim pengalihan ke `/login?callbackURL=/ganti-sandi`. Karena itu `ambilSesi` (`src/lib/sesi.ts`) membaca cookie dari `cookies()`, dan logout tidak dilakukan di server action dengan header permintaan.
- **Tombol Keluar** (`tombol-keluar.tsx`, menu profil) juga pindah ke `/login` dengan muat ulang penuh (`keluarDanMuatUlang`), agar tampilan pengguna sebelumnya yang tersimpan di peramban tidak tersisa di komputer yang dipakai bersama. `authClient.signOut()` bisa gagal dengan dua cara: melempar galat (jaringan putus) atau mengembalikan `{ error }` tanpa melempar (server menjawab 4xx atau 5xx). Keduanya dianggap gagal (`cobaKeluar`). Bila gagal, halaman tidak berpindah karena pengguna masih masuk, tombolnya aktif kembali, dan tampil "Gagal keluar. Anda masih masuk di perangkat ini. Periksa koneksi lalu coba lagi." Di menu profil pesan itu berupa toast. Di `/ganti-sandi` dan `/akun-ditolak`, yang berada di luar layout aplikasi tanpa Toaster, pesannya tampil di bawah tombol.
- **Log server action dimatikan** (`logging.serverFunctions: false` di `next.config.ts`), karena mode pengembangan mencatat argumen server action, termasuk kata sandi saat ganti kata sandi.
- **Hari kerja dihitung dengan tanggal WIT** (`src/lib/alur/waktu.ts`) agar hasilnya sama di server dan peramban.
- **Warna status per tahap**, bukan per status: Tim Administrasi `--status-diterima`, PPK `--status-diperiksa`, PPSPM `--status-ppspm`, Bendahara `--status-bayar`; Diserahkan ulang, Dikembalikan, dan Selesai punya token sendiri. Pemetaan kode ke token ada di `src/components/alur/lencana-status.tsx` (`warnaStatus`). `--status-lengkap` dipakai kartu persentase dan checklist.
- **Blok "Lama proses per tahap"** (`lamaProsesPerTahap` di `src/lib/alur/tahap.ts`, komponen `dashboard/lama-proses-tahap.tsx`) sengaja terpisah karena masih dievaluasi Kasubbag Umum dan Kepala BPS.
- **Hari libur dan batas waktu** dibaca dari tabel `hari_libur` dan `batas_waktu` (`ambilKalender`), lalu diteruskan sebagai `Kalender` ke fungsi di `src/lib/alur/` (keputusan desain nomor 7). `HARI_LIBUR_SEMENTARA` di `src/lib/hari-kerja.ts` dan `KALENDER_BAWAAN` hanya nilai bawaan untuk test. `scripts/pengingat.ts` juga membaca tabel `hari_libur`.

## Belum dikerjakan

Backend Tahap 1 sampai 6 (lihat `docs/backend/issue.md`) sudah selesai. Tahap 7 baru sebagian: kegiatan dan distrik tujuan sudah dikelola dari Data Referensi; tim, hari libur, dan batas waktu masih lewat CSV dan `db:seed`. Sesudahnya: isi pengingat, menu "Perlu tindakan saya", dan identitas visual resmi BPS.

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
