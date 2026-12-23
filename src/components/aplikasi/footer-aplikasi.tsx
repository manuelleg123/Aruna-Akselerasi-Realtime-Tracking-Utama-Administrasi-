import { Coffee, Heart } from "lucide-react";
import { Wadah } from "@/components/wadah";

/**
 * Footer di bawah area konten semua halaman yang wajib login, tetap terlihat
 * saat digulir. Di ponsel dibuat sependek mungkin.
 */
export function FooterAplikasi() {
  return (
    <footer className="sticky bottom-0 z-20 border-t border-border bg-background">
      <Wadah className="flex flex-col py-1.5 text-[11px] leading-4 text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-3 sm:text-xs">
        <p className="flex flex-wrap items-center gap-x-1">
          © 2026 Tim TI BPS Sorsel with
          <Heart role="img" aria-label="cinta" className="size-3" />
          and
          <Coffee role="img" aria-label="kopi" className="size-3" />
        </p>
        <p>
          Develop by{" "}
          <a
            href="https://github.com/mengxi-ream"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            mengxi-ream
          </a>{" "}
          Customized by Tim TI BPS Sorsel
        </p>
      </Wadah>
    </footer>
  );
}
