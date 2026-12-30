import { cn } from "cn";
import Image from "next/image";
import Link from "next/link";

const ALT = "ARUNA - Akselerasi Realtime & Tracking Utama Administrasi";

/**
 * Logo ARUNA (640 x 136) untuk mode terang dan gelap. Tema dipilih lewat kelas
 * `.dark` (next-themes), bukan media query, jadi keduanya dimuat eager: logo
 * ada di atas layar, filenya kecil (sekitar 15 KB), dan tidak berkedip saat
 * tema diganti. Lebar tampil diatur lewat `className` (bawaan 192px, selebar
 * ruang sidebar).
 */
export function GambarLogoAruna({
  className = "w-48",
  sizes = "192px",
}: {
  className?: string;
  sizes?: string;
}) {
  return (
    <>
      <Image
        src="/brand/aruna-logo-terang.png"
        alt={ALT}
        width={640}
        height={136}
        sizes={sizes}
        loading="eager"
        className={cn("h-auto dark:hidden", className)}
      />
      <Image
        src="/brand/aruna-logo-gelap.png"
        alt={ALT}
        width={640}
        height={136}
        sizes={sizes}
        loading="eager"
        className={cn("hidden h-auto dark:block", className)}
      />
    </>
  );
}

/** Logo di kiri atas sidebar, tautan ke halaman utama sesuai role (alamat awal). */
export function LogoAruna({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="flex items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <GambarLogoAruna />
    </Link>
  );
}
