"use client";

import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  BUTIR_KELENGKAPAN,
  BUTIR_PEMERIKSAAN,
  LABEL_KELENGKAPAN,
  LABEL_PEMERIKSAAN,
} from "@/lib/alur/checklist";
import type {
  Kelengkapan,
  KodeKelengkapan,
  KodePemeriksaan,
  NilaiKelengkapan,
  NilaiPemeriksaan,
  Pemeriksaan,
} from "@/lib/alur/tipe";

type Jenis = "baik" | "buruk" | "netral";

const GAYA_TERPILIH: Record<Jenis, string> = {
  baik: "aria-pressed:bg-status-lengkap-latar aria-pressed:text-status-lengkap aria-pressed:border-transparent",
  buruk:
    "aria-pressed:bg-status-dikembalikan-latar aria-pressed:text-status-dikembalikan aria-pressed:border-transparent",
  netral: "aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:border-muted-foreground",
};

const GAYA_TEKS: Record<Jenis, string> = {
  baik: "text-success font-medium",
  buruk: "text-destructive font-medium",
  netral: "text-muted-foreground",
};

/** Satu butir checklist: label, lalu pilihan (bisa diubah) atau hasil (hanya dibaca). */
function ButirChecklist<N extends string>({
  label,
  nilai,
  pilihan,
  jenisNilai,
  bisaUbah,
  menunggu = false,
  onPilih,
  children,
}: {
  label: string;
  nilai: N | null;
  pilihan: Record<N, string>;
  jenisNilai: (n: N) => Jenis;
  bisaUbah: boolean;
  /** Ada aksi yang sedang diproses server: pilihan dikunci sementara. */
  menunggu?: boolean;
  onPilih?: (n: N) => void;
  children?: React.ReactNode;
}) {
  return (
    <li className="border-t border-border py-2.5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm">
        <span>{label}</span>
        {bisaUbah ? (
          <ToggleGroup
            aria-label={label}
            value={nilai ? [nilai] : []}
            onValueChange={(v) => v[0] && onPilih?.(v[0] as N)}
            disabled={menunggu}
            variant="outline"
            size="sm"
            spacing={1}
            className="flex-wrap"
          >
            {(Object.keys(pilihan) as N[]).map((n) => (
              <ToggleGroupItem key={n} value={n} className={GAYA_TERPILIH[jenisNilai(n)]}>
                {pilihan[n]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : nilai ? (
          <span className={GAYA_TEKS[jenisNilai(nilai)]}>{pilihan[nilai]}</span>
        ) : (
          <span className="text-muted-foreground">Belum dicek</span>
        )}
      </div>
      {children}
    </li>
  );
}

const jenisKelengkapan = (n: NilaiKelengkapan): Jenis =>
  n === "ada" ? "baik" : n === "tidak" ? "buruk" : "netral";

const jenisPemeriksaan = (n: NilaiPemeriksaan): Jenis =>
  n === "sesuai" ? "baik" : n === "perbaikan" ? "buruk" : "netral";

/** Kelengkapan berkas: Ada / Tidak ada / Tidak berlaku, tanpa catatan. */
export function ChecklistKelengkapan({
  nilai,
  bisaUbah = false,
  menunggu = false,
  onPilih,
}: {
  nilai: Kelengkapan;
  bisaUbah?: boolean;
  menunggu?: boolean;
  onPilih?: (kode: KodeKelengkapan, n: NilaiKelengkapan) => void;
}) {
  return (
    <ul>
      {BUTIR_KELENGKAPAN.map((b) => (
        <ButirChecklist
          key={b.kode}
          label={b.label}
          nilai={nilai[b.kode]}
          pilihan={LABEL_KELENGKAPAN}
          jenisNilai={jenisKelengkapan}
          bisaUbah={bisaUbah}
          menunggu={menunggu}
          onPilih={(n) => onPilih?.(b.kode, n)}
        />
      ))}
    </ul>
  );
}

/** Pemeriksaan PPK: Sesuai / Perlu perbaikan / N/A, dengan catatan untuk butir bermasalah. */
export function ChecklistPemeriksaan({
  nilai,
  bisaUbah = false,
  menunggu = false,
  onPilih,
  onCatatan,
  onCatatanSelesai,
}: {
  nilai: Pemeriksaan;
  bisaUbah?: boolean;
  menunggu?: boolean;
  onPilih?: (kode: KodePemeriksaan, n: NilaiPemeriksaan) => void;
  /** Setiap ketikan (hanya mengubah draf, belum disimpan). */
  onCatatan?: (kode: KodePemeriksaan, catatan: string) => void;
  /** Isian catatan ditinggalkan: simpan sekarang. */
  onCatatanSelesai?: (kode: KodePemeriksaan) => void;
}) {
  return (
    <ul>
      {BUTIR_PEMERIKSAAN.map((b) => {
        const butir = nilai[b.kode];
        const perbaikan = butir.nilai === "perbaikan";
        return (
          <ButirChecklist
            key={b.kode}
            label={b.label}
            nilai={butir.nilai}
            pilihan={LABEL_PEMERIKSAAN}
            jenisNilai={jenisPemeriksaan}
            bisaUbah={bisaUbah}
            menunggu={menunggu}
            onPilih={(n) => onPilih?.(b.kode, n)}
          >
            {perbaikan && bisaUbah && (
              <Input
                className="mt-2"
                aria-label={`Catatan untuk pelaksana: ${b.label}`}
                placeholder="Catatan untuk pelaksana"
                value={butir.catatan ?? ""}
                onChange={(e) => onCatatan?.(b.kode, e.target.value)}
                onBlur={() => onCatatanSelesai?.(b.kode)}
              />
            )}
            {perbaikan && !bisaUbah && butir.catatan && (
              <p className="mt-1 text-sm text-destructive">{butir.catatan}</p>
            )}
            {butir.catatanSebelumnya && (
              <p className="mt-1 text-xs text-muted-foreground">
                Catatan sebelumnya: {butir.catatanSebelumnya}
              </p>
            )}
          </ButirChecklist>
        );
      })}
    </ul>
  );
}
