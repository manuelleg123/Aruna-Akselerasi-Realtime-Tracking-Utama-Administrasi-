import { Coffee, Heart } from "lucide-react";
import { Wadah } from "@/components/wadah";

/** Footer di bawah area konten semua halaman yang wajib login. */
export function FooterAplikasi() {
  return (
    <footer className="border-t border-border">
      <Wadah className="flex flex-col gap-1 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="flex flex-wrap items-center gap-x-1">
          © 2026 Tim TI BPS Sorsel with
          <Heart role="img" aria-label="cinta" className="size-3.5" />
          and
          <Coffee role="img" aria-label="kopi" className="size-3.5" />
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
