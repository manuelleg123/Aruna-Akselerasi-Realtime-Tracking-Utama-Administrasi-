import type { Metadata } from "next";
import { Gabarito, Geist_Mono } from "next/font/google";
import { PenyediaTema } from "@/components/penyedia-tema";
import "./globals.css";

// Font utama mengikuti template VisActor.
const gabarito = Gabarito({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ARUNA",
  description:
    "Akselerasi Realtime dan Tracking Utama Administrasi, BPS Kabupaten Sorong Selatan",
  // Favicon mengikuti tema peramban/perangkat, bukan tombol tema aplikasi.
  // public/favicon.ico (16, 32, 48) cadangan untuk peramban lama.
  icons: {
    icon: [
      {
        url: "/brand/favicon-terang.png",
        type: "image/png",
        sizes: "48x48",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/favicon-gelap.png",
        type: "image/png",
        sizes: "48x48",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    // Dari src/app/apple-icon.png. Ditulis di sini karena `icons` di atas
    // menggantikan tautan ikon yang dibuat otomatis dari file.
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes menambah kelas tema di <html> sebelum React hydrate.
    <html
      lang="id"
      className={`${gabarito.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background font-sans">
        <PenyediaTema>{children}</PenyediaTema>
      </body>
    </html>
  );
}
