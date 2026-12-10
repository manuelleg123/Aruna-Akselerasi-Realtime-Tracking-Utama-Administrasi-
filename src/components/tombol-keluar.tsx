"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function TombolKeluar() {
  const router = useRouter();
  const [sedangKeluar, mulai] = useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={sedangKeluar}
      onClick={() =>
        mulai(async () => {
          await authClient.signOut();
          router.push("/login");
          router.refresh();
        })
      }
    >
      {sedangKeluar ? "Keluar..." : "Keluar"}
    </Button>
  );
}
