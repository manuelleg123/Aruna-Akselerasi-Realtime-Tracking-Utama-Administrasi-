"use client";

import { ThemeProvider } from "next-themes";

/** Mode terang, gelap, atau ikut sistem. Pilihan disimpan di localStorage. */
export function PenyediaTema({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );
}
