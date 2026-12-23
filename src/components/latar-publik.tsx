import { GambarLogoAruna } from "@/components/aplikasi/logo-aruna";
import { TombolTema } from "@/components/tombol-tema";

/** Pembungkus halaman publik (beranda, login): tanpa sidebar, latar dot-matrix. */
export function LatarPublik({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <div aria-hidden className="dot-matrix absolute inset-0 -z-10" />
      <div className="flex justify-end p-4">
        <TombolTema />
      </div>
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <h1>
            <GambarLogoAruna className="w-72 sm:w-80" sizes="320px" />
          </h1>
          <div className="text-sm text-muted-foreground">BPS Kabupaten Sorong Selatan</div>
        </div>
        {children}
      </main>
    </div>
  );
}
