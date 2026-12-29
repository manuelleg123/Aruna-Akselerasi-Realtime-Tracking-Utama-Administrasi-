"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/** Tombol keluar untuk halaman akun di luar app shell. */
export function TombolKeluar({ variant = "outline" }: { variant?: "outline" | "default" }) {
  const router = useRouter();
  const [sedangKeluar, mulai] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      disabled={sedangKeluar}
      onClick={() =>
        mulai(async () => {
          await authClient.signOut();
          router.push("/login");
          router.refresh();
        })
      }
    >
      <LogOut />
      {sedangKeluar ? "Keluar..." : "Keluar"}
    </Button>
  );
}
