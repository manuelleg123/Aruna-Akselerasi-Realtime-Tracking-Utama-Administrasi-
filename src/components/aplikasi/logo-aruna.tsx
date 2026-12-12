import Image from "next/image";
import Link from "next/link";

const ALT = "ARUNA - Akselerasi Realtime & Tracking Utama Administrasi";

/**
 * Logo ARUNA di kiri atas sidebar, tautan ke dashboard. Logo berwarna untuk
 * mode terang, putih untuk mode gelap. Tema dipilih lewat kelas `.dark`
 * (next-themes), bukan media query, jadi keduanya dimuat eager: logo ada di
 * atas layar, filenya kecil (di bawah 15 KB), dan tidak berkedip saat tema
 * diganti. File disiapkan dari aset Kasubbag Umum: dipotong sesuai isi,
 * lebar 400px (sekitar 2 kali ukuran tampil).
 */
export function LogoAruna({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/dashboard"
      onClick={onClick}
      className="flex items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <Image
        src="/brand/aruna-logo.png"
        alt={ALT}
        width={400}
        height={117}
        sizes="176px"
        loading="eager"
        className="h-auto w-44 dark:hidden"
      />
      <Image
        src="/brand/aruna-logo-putih.png"
        alt={ALT}
        width={400}
        height={117}
        sizes="176px"
        loading="eager"
        className="hidden h-auto w-44 dark:block"
      />
    </Link>
  );
}
