"use client";

import { UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { useDataAruna } from "@/components/aplikasi/penyedia-data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  BATAS_ADMIN,
  JABATAN,
  LABEL_ADMIN,
  LABEL_JABATAN as LABEL,
  LABEL_ROLE,
  type Jabatan,
} from "@/lib/alur/akses";
import { denganTitik } from "@/lib/alur/status";
import { useAdmin } from "./konteks-admin";

/** Tahap yang berhenti bila jabatannya kosong. */
const AKIBAT_KOSONG: Record<Jabatan, string> = {
  ppk: "pemeriksaan PPK",
  ppspm: "penerbitan SPM",
  bendahara: "pembayaran dan penyelesaian SPJ",
};

/**
 * Penunjukan PPK, PPSPM, dan Bendahara dari pengguna pengelola keuangan,
 * masing-masing satu orang dan tidak boleh dirangkap. Mengganti pejabat yang
 * sudah ada meminta konfirmasi yang menyebut nama keduanya.
 */
export function PenunjukanPejabat() {
  const { penggunaAktif, jalankan, sedang } = useAdmin();
  const [usulan, setUsulan] = useState<{ jabatan: Jabatan; id: string | null } | null>(null);
  const pengelola = penggunaAktif.filter((u) => u.role === "pengelola");
  const pejabat = (j: Jabatan) => penggunaAktif.find((u) => u[j]);
  const kosong = JABATAN.filter((j) => !pejabat(j));

  const pilih = (jabatan: Jabatan, id: string | null) => {
    const lama = pejabat(jabatan);
    if (lama && lama.id !== id) setUsulan({ jabatan, id });
    else if (!lama) void jalankan({ jenis: "tunjuk", jabatan, id });
  };

  const lama = usulan && pejabat(usulan.jabatan);
  const baru = usulan?.id ? penggunaAktif.find((u) => u.id === usulan.id) : undefined;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        {JABATAN.map((j) => (
          <Field key={j}>
            <FieldLabel htmlFor={`tunjuk-${j}`}>{LABEL[j]}</FieldLabel>
            <NativeSelect
              id={`tunjuk-${j}`}
              value={pejabat(j)?.id ?? ""}
              onChange={(e) => pilih(j, e.target.value || null)}
              disabled={sedang !== null}
              className="w-full"
            >
              <NativeSelectOption value="">Belum ditunjuk</NativeSelectOption>
              {pengelola.map((u) => {
                const rangkap = JABATAN.find((x) => x !== j && u[x]);
                return (
                  <NativeSelectOption key={u.id} value={u.id} disabled={!!rangkap}>
                    {u.nama}
                    {rangkap && ` (${LABEL[rangkap]})`}
                  </NativeSelectOption>
                );
              })}
            </NativeSelect>
          </Field>
        ))}
      </div>
      {kosong.length > 0 && (
        <p className="text-sm font-medium text-destructive">
          {kosong.map((j) => LABEL[j]).join(", ")} belum ditunjuk. Berkas tidak bisa melewati{" "}
          {kosong.map((j) => AKIBAT_KOSONG[j]).join(", ")} sampai pejabatnya ditunjuk.
        </p>
      )}

      <AlertDialog open={usulan !== null} onOpenChange={(buka) => !buka && setUsulan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {baru
                ? `Ganti ${LABEL[usulan!.jabatan]}?`
                : `Kosongkan ${usulan && LABEL[usulan.jabatan]}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {baru
                ? `${baru.nama} akan ditunjuk sebagai ${LABEL[usulan!.jabatan]}. Penunjukan ${lama?.nama} sebagai ${LABEL[usulan!.jabatan]} dilepas.`
                : `Penunjukan ${lama?.nama} sebagai ${usulan && LABEL[usulan.jabatan]} dilepas dan jabatan ini menjadi kosong.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (usulan) void jalankan({ jenis: "tunjuk", jabatan: usulan.jabatan, id: usulan.id });
                setUsulan(null);
              }}
            >
              {baru ? "Ganti" : "Kosongkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/**
 * Penunjukan Administrator dari pengguna mana pun, paling banyak `BATAS_ADMIN`.
 * Menunjuk dan melepas meminta konfirmasi yang menyebut nama orangnya. Admin
 * tidak bisa melepas dirinya sendiri, jadi selalu tersisa minimal 1 admin.
 */
export function PenunjukanAdmin() {
  const { pengguna } = useDataAruna();
  const { penggunaAktif, jalankan, sedang } = useAdmin();
  const [calon, setCalon] = useState("");
  const [usulan, setUsulan] = useState<{ jenis: "tunjukAdmin" | "lepasAdmin"; id: string } | null>(
    null,
  );
  const admin = penggunaAktif.filter((u) => u.admin);
  const penuh = admin.length >= BATAS_ADMIN;
  const pilihan = penggunaAktif.filter((u) => !u.admin);
  const orang = usulan && penggunaAktif.find((u) => u.id === usulan.id);

  return (
    <section aria-labelledby="judul-admin" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="judul-admin" className="font-medium">
          {LABEL_ADMIN}
        </h3>
        <Badge variant="secondary">
          {admin.length} dari {BATAS_ADMIN}
        </Badge>
      </div>
      <ul className="flex flex-col gap-2">
        {admin.map((u) => (
          <li
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
          >
            <span className="min-w-0 text-sm">
              <span className="block font-medium">{u.nama}</span>
              <span className="block text-xs text-muted-foreground">
                {LABEL_ROLE[u.role]}
                {u.tim && ` · Tim ${u.tim}`}
                {u.id === pengguna.id && " · Akun yang sedang dipakai"}
              </span>
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={u.id === pengguna.id || sedang !== null}
              title={u.id === pengguna.id ? "Anda tidak bisa melepas diri sendiri" : undefined}
              onClick={() => setUsulan({ jenis: "lepasAdmin", id: u.id })}
            >
              <UserMinus />
              Lepas
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-end gap-2">
        <Field className="min-w-56 flex-1">
          <FieldLabel htmlFor="tunjuk-admin">Tunjuk {LABEL_ADMIN}</FieldLabel>
          <NativeSelect
            id="tunjuk-admin"
            value={calon}
            onChange={(e) => setCalon(e.target.value)}
            disabled={penuh}
            className="w-full"
          >
            <NativeSelectOption value="">Pilih pengguna</NativeSelectOption>
            {pilihan.map((u) => (
              <NativeSelectOption key={u.id} value={u.id}>
                {u.nama} · {LABEL_ROLE[u.role]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Button
          disabled={penuh || !calon || sedang !== null}
          onClick={() => setUsulan({ jenis: "tunjukAdmin", id: calon })}
        >
          <UserPlus />
          Tunjuk
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {penuh
          ? `Sudah ${BATAS_ADMIN} ${LABEL_ADMIN}: ${denganTitik(admin.map((u) => u.nama).join(" dan "))} Lepas salah satu untuk menunjuk yang lain.`
          : `Calon dari semua pengguna, apa pun rolenya. Yang ditunjuk tetap memakai role dan timnya, dan tetap bisa menjadi pelaksana perjalanan dinas.`}
      </p>

      <AlertDialog open={usulan !== null} onOpenChange={(buka) => !buka && setUsulan(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {usulan?.jenis === "lepasAdmin" ? `Lepas ${LABEL_ADMIN}?` : `Tunjuk ${LABEL_ADMIN}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {orang &&
                (usulan?.jenis === "lepasAdmin"
                  ? `${orang.nama} tidak lagi menjadi ${LABEL_ADMIN} dan kembali hanya sebagai ${LABEL_ROLE[orang.role]}.`
                  : `${orang.nama} akan ditunjuk sebagai ${LABEL_ADMIN}. Role (${LABEL_ROLE[orang.role]}) dan timnya tidak berubah.`)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (usulan) {
                  const u = usulan;
                  void jalankan(u).then((hasil) => {
                    if (hasil.ok && u.jenis === "tunjukAdmin") setCalon("");
                  });
                }
                setUsulan(null);
              }}
            >
              {usulan?.jenis === "lepasAdmin" ? "Lepas" : "Tunjuk"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
