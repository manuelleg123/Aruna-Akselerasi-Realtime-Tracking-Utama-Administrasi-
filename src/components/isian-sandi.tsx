"use client";

import { cn } from "cn";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

/**
 * Isian kata sandi dengan tombol mata untuk menampilkan atau menyembunyikan
 * isinya. Tombolnya `type="button"` (tidak mengirim form), bisa dipakai dengan
 * papan ketik, dan punya label untuk pembaca layar.
 */
export function IsianSandi({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [tampil, setTampil] = useState(false);
  const label = tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi";
  return (
    <div className="relative">
      <Input {...props} type={tampil ? "text" : "password"} className={cn("pr-10", className)} />
      <button
        type="button"
        onClick={() => setTampil((t) => !t)}
        aria-label={label}
        aria-pressed={tampil}
        aria-controls={props.id}
        title={label}
        disabled={props.disabled}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
      >
        {tampil ? (
          <EyeOff className="size-4" aria-hidden />
        ) : (
          <Eye className="size-4" aria-hidden />
        )}
      </button>
    </div>
  );
}
