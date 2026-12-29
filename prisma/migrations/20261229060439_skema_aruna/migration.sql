/*
  Warnings:

  - You are about to drop the column `role` on the `user` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `user` DROP COLUMN `role`;

-- CreateTable
CREATE TABLE `tim` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `tim_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pegawai` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` VARCHAR(191) NULL,
    `nama` VARCHAR(191) NOT NULL,
    `jabatan` VARCHAR(191) NULL,
    `role` ENUM('pengelola', 'kasubbag', 'kepala', 'pj', 'pelaksana') NOT NULL,
    `tim_id` INTEGER NULL,
    `admin` BOOLEAN NOT NULL DEFAULT false,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `wajib_ganti_sandi` BOOLEAN NOT NULL DEFAULT false,
    `dibuat_pada` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `diubah_pada` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pegawai_user_id_key`(`user_id`),
    UNIQUE INDEX `pegawai_nama_key`(`nama`),
    INDEX `pegawai_tim_id_idx`(`tim_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `penunjukan_pejabat` (
    `jabatan` ENUM('ppk', 'ppspm', 'bendahara') NOT NULL,
    `pegawai_id` INTEGER NOT NULL,
    `ditunjuk_oleh_id` INTEGER NULL,
    `ditunjuk_pada` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `penunjukan_pejabat_pegawai_id_key`(`pegawai_id`),
    INDEX `penunjukan_pejabat_ditunjuk_oleh_id_idx`(`ditunjuk_oleh_id`),
    PRIMARY KEY (`jabatan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kegiatan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `kegiatan_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tujuan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `tujuan_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `berkas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nomor` VARCHAR(20) NOT NULL,
    `pelaksana_id` INTEGER NOT NULL,
    `tim_id` INTEGER NOT NULL,
    `kegiatan_id` INTEGER NOT NULL,
    `tujuan_id` INTEGER NOT NULL,
    `nomor_st` VARCHAR(191) NOT NULL,
    `tanggal_mulai` DATE NOT NULL,
    `tanggal_selesai` DATE NOT NULL,
    `penyerah` VARCHAR(191) NOT NULL,
    `penerima_id` INTEGER NOT NULL,
    `status` ENUM('diterima', 'diperiksa', 'dikembalikan', 'ulang', 'diteruskan_ppk', 'diperiksa_ppk', 'diteruskan_ppspm', 'penerbitan_spm', 'diteruskan_bendahara', 'proses_pembayaran', 'selesai') NOT NULL,

    UNIQUE INDEX `berkas_nomor_key`(`nomor`),
    INDEX `berkas_pelaksana_id_idx`(`pelaksana_id`),
    INDEX `berkas_tim_id_idx`(`tim_id`),
    INDEX `berkas_kegiatan_id_idx`(`kegiatan_id`),
    INDEX `berkas_tujuan_id_idx`(`tujuan_id`),
    INDEX `berkas_penerima_id_idx`(`penerima_id`),
    INDEX `berkas_status_idx`(`status`),
    INDEX `berkas_nomor_st_idx`(`nomor_st`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kelengkapan_berkas` (
    `berkas_id` INTEGER NOT NULL,
    `kode` VARCHAR(32) NOT NULL,
    `nilai` ENUM('ada', 'tidak', 'na', 'kosong') NOT NULL DEFAULT 'kosong',

    PRIMARY KEY (`berkas_id`, `kode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pemeriksaan_berkas` (
    `berkas_id` INTEGER NOT NULL,
    `kode` VARCHAR(32) NOT NULL,
    `nilai` ENUM('sesuai', 'perbaikan', 'na', 'kosong') NOT NULL DEFAULT 'kosong',
    `catatan` TEXT NULL,
    `catatan_sebelumnya` TEXT NULL,

    PRIMARY KEY (`berkas_id`, `kode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_berkas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `berkas_id` INTEGER NOT NULL,
    `jenis` ENUM('diterima', 'diperiksa', 'dikembalikan', 'ulang', 'diteruskan_ppk', 'diperiksa_ppk', 'diteruskan_ppspm', 'penerbitan_spm', 'diteruskan_bendahara', 'proses_pembayaran', 'selesai', 'catatan') NOT NULL,
    `tahap_kembali` ENUM('penerimaan', 'ppk', 'ppspm') NULL,
    `keterangan` TEXT NULL,
    `oleh_id` INTEGER NOT NULL,
    `waktu` DATETIME(3) NOT NULL,

    INDEX `riwayat_berkas_berkas_id_waktu_idx`(`berkas_id`, `waktu`),
    INDEX `riwayat_berkas_oleh_id_idx`(`oleh_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `butir_kembali` (
    `riwayat_id` INTEGER NOT NULL,
    `kode` VARCHAR(32) NOT NULL,
    `catatan` TEXT NOT NULL,

    PRIMARY KEY (`riwayat_id`, `kode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hak_akses_menu` (
    `role` ENUM('pengelola', 'kasubbag', 'kepala', 'pj', 'pelaksana') NOT NULL,
    `menu` ENUM('dashboard', 'register', 'serah_terima', 'lacak') NOT NULL,

    PRIMARY KEY (`role`, `menu`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hari_libur` (
    `tanggal` DATE NOT NULL,
    `keterangan` VARCHAR(191) NOT NULL,
    `jenis` ENUM('nasional', 'cuti_bersama', 'daerah') NOT NULL,

    PRIMARY KEY (`tanggal`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `batas_waktu` (
    `kode` ENUM('pemasukan', 'admin', 'ppk', 'ppspm', 'bendahara', 'pelaksana') NOT NULL,
    `hari_kerja` INTEGER NOT NULL,

    PRIMARY KEY (`kode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `penomoran_berkas` (
    `tahun` INTEGER NOT NULL,
    `nomor_terakhir` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`tahun`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pegawai` ADD CONSTRAINT `pegawai_tim_id_fkey` FOREIGN KEY (`tim_id`) REFERENCES `tim`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penunjukan_pejabat` ADD CONSTRAINT `penunjukan_pejabat_pegawai_id_fkey` FOREIGN KEY (`pegawai_id`) REFERENCES `pegawai`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penunjukan_pejabat` ADD CONSTRAINT `penunjukan_pejabat_ditunjuk_oleh_id_fkey` FOREIGN KEY (`ditunjuk_oleh_id`) REFERENCES `pegawai`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `berkas` ADD CONSTRAINT `berkas_pelaksana_id_fkey` FOREIGN KEY (`pelaksana_id`) REFERENCES `pegawai`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `berkas` ADD CONSTRAINT `berkas_tim_id_fkey` FOREIGN KEY (`tim_id`) REFERENCES `tim`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `berkas` ADD CONSTRAINT `berkas_kegiatan_id_fkey` FOREIGN KEY (`kegiatan_id`) REFERENCES `kegiatan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `berkas` ADD CONSTRAINT `berkas_tujuan_id_fkey` FOREIGN KEY (`tujuan_id`) REFERENCES `tujuan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `berkas` ADD CONSTRAINT `berkas_penerima_id_fkey` FOREIGN KEY (`penerima_id`) REFERENCES `pegawai`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kelengkapan_berkas` ADD CONSTRAINT `kelengkapan_berkas_berkas_id_fkey` FOREIGN KEY (`berkas_id`) REFERENCES `berkas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemeriksaan_berkas` ADD CONSTRAINT `pemeriksaan_berkas_berkas_id_fkey` FOREIGN KEY (`berkas_id`) REFERENCES `berkas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_berkas` ADD CONSTRAINT `riwayat_berkas_berkas_id_fkey` FOREIGN KEY (`berkas_id`) REFERENCES `berkas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_berkas` ADD CONSTRAINT `riwayat_berkas_oleh_id_fkey` FOREIGN KEY (`oleh_id`) REFERENCES `pegawai`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `butir_kembali` ADD CONSTRAINT `butir_kembali_riwayat_id_fkey` FOREIGN KEY (`riwayat_id`) REFERENCES `riwayat_berkas`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
