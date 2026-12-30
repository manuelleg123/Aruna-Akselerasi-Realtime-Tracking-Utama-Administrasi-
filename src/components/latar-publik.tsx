import { cn } from "cn";
import { GambarLogoAruna } from "@/components/aplikasi/logo-aruna";
import { TombolTema } from "@/components/tombol-tema";

/**
 * Lingkaran hiasan di belakang kartu: posisi dan ukuran tetap. Yang di tepi
 * layar terpotong oleh `overflow-hidden`, jadi tidak menimbulkan gulir ke samping.
 */
const LINGKARAN = [
  { kelas: "top-[10%] left-[9%] size-20 bg-publik-biru", tunda: "0s" },
  { kelas: "-bottom-16 -left-16 size-56 bg-publik-biru", tunda: "-3s" },
  { kelas: "top-[66%] left-[17%] size-16 bg-publik-oranye", tunda: "-6s" },
  { kelas: "top-[14%] -right-10 size-36 bg-publik-oranye sm:right-[7%]", tunda: "-2s" },
  { kelas: "top-[72%] right-[16%] size-28 bg-publik-abu", tunda: "-5s" },
  { kelas: "bottom-[8%] right-[29%] size-16 bg-publik-hijau", tunda: "-8s" },
];

/**
 * Pembungkus halaman publik (login, ganti kata sandi, akun ditolak): tanpa
 * sidebar, latar gradasi biru muda ke oranye muda dengan lingkaran hiasan,
 * tombol tema di kanan atas. Isinya biasanya `KartuPublik`.
 */
export function LatarPublik({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden bg-linear-135 from-publik-awal via-publik-tengah to-publik-akhir">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {LINGKARAN.map((l) => (
          <span
            key={l.kelas}
            className={cn("animasi-melayang absolute rounded-full opacity-50", l.kelas)}
            style={{ animationDelay: l.tunda }}
          />
        ))}
      </div>
      <div className="flex justify-end p-4">
        <TombolTema />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
        {children}
      </main>
    </div>
  );
}

/**
 * Kartu halaman publik: logo ARUNA dan nama satker di atas, isi di tengah,
 * garis pemisah dan hak cipta di bawah.
 */
export function KartuPublik({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-md rounded-2xl bg-card p-6 text-sm text-card-foreground shadow-2xl ring-1 ring-foreground/5 sm:p-8">
      <div className="mb-6 flex flex-col items-center gap-1 text-center">
        <h1>
          <GambarLogoAruna className="w-64 sm:w-72" sizes="288px" />
        </h1>
        <div className="text-sm text-muted-foreground">BPS Kabupaten Sorong Selatan</div>
      </div>
      {children}
      <div className="mt-6 border-t pt-4 text-center text-xs text-muted-foreground">
        © 2026 BPS Kabupaten Sorong Selatan
      </div>
    </div>
  );
}
