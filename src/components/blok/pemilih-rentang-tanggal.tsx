"use client";

import { format, parseISO } from "date-fns";
import { id as localeDateFns } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import type { DateRange } from "react-day-picker";
import { id as localeKalender } from "react-day-picker/locale";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const FORMAT_URL = "yyyy-MM-dd";

/**
 * Pemilih rentang tanggal. Nilai disimpan di URL (`?dari=…&sampai=…`), sehingga
 * halaman server bisa memakainya langsung untuk query. Rentang yang tampil
 * (`dari`, `sampai`) adalah hasil validasi server, format yyyy-MM-dd.
 */
export function PemilihRentangTanggal({
  dari,
  sampai,
  className,
}: {
  dari: string;
  sampai: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [terbuka, setTerbuka] = useState(false);
  const [pilihan, setPilihan] = useState<DateRange | undefined>();
  const [sedangMemuat, mulai] = useTransition();

  const rentang: DateRange = { from: parseISO(dari), to: parseISO(sampai) };
  const tampil = pilihan ?? rentang;

  function pilih(baru: DateRange | undefined) {
    setPilihan(baru);
    // Tunggu sampai dua tanggal dipilih sebelum memperbarui URL.
    if (!baru?.from || !baru.to) return;
    const params = new URLSearchParams(searchParams);
    params.set("dari", format(baru.from, FORMAT_URL));
    params.set("sampai", format(baru.to, FORMAT_URL));
    setTerbuka(false);
    setPilihan(undefined);
    mulai(() => router.replace(`${pathname}?${params}`, { scroll: false }));
  }

  return (
    <Popover
      open={terbuka}
      onOpenChange={(buka) => {
        setTerbuka(buka);
        if (!buka) setPilihan(undefined);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("w-[17rem] justify-start font-normal", className)}
            aria-busy={sedangMemuat}
          />
        }
      >
        <CalendarIcon />
        <span className={cn(sedangMemuat && "opacity-60")}>
          {format(rentang.from!, "d MMM yyyy", { locale: localeDateFns })} –{" "}
          {format(rentang.to!, "d MMM yyyy", { locale: localeDateFns })}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="range"
          locale={localeKalender}
          numberOfMonths={2}
          defaultMonth={tampil.from}
          selected={tampil}
          onSelect={pilih}
          resetOnSelect
          disabled={{ after: new Date() }}
        />
      </PopoverContent>
    </Popover>
  );
}
