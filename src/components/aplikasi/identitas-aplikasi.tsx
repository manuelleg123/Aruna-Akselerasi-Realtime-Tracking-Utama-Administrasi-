import Link from "next/link";

/** Blok identitas di bawah sidebar (pengganti blok "Powered by VisActor" di template). */
export function IdentitasAplikasi() {
  return (
    <Link
      href="/"
      className="relative isolate my-2 flex flex-col items-center justify-center gap-1 px-4 py-4 text-center"
    >
      <div className="dot-matrix absolute inset-0 -z-10" />
      <span className="text-lg font-semibold tracking-wide text-sidebar-accent-foreground">
        ARUNA
      </span>
      <span className="text-xs text-muted-foreground">BPS Kabupaten Sorong Selatan</span>
    </Link>
  );
}
