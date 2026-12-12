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
