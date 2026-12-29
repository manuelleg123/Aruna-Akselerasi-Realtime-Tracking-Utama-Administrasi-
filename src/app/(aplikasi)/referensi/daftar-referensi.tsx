"use client";

import { Pencil, Plus, Power, PowerOff, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { KeadaanKosong } from "@/components/alur/keadaan-kosong";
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
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  kunciNama,
  LABEL_REFERENSI,
  rapikanNama,
  tolakNama,
  type BarisReferensi,
} from "@/lib/data/aturan-referensi";
import { PANJANG_NAMA_REFERENSI, type JenisReferensi } from "@/lib/validasi/aksi-referensi";
import type { JalankanReferensi } from "./tampilan-referensi";

/** Ganti nama hanya untuk salah tulis; perubahan nama resmi = data baru. */
const PESAN_GANTI_NAMA =
  "Ganti nama hanya untuk memperbaiki salah tulis. Bila namanya berubah secara resmi, tambahkan data baru lalu nonaktifkan yang lama, agar berkas lama tetap memakai nama lamanya.";

type Props = {
  jenis: JenisReferensi;
  daftar: BarisReferensi[];
  jalankan: JalankanReferensi;
  /** Kunci aksi yang sedang diproses, `null` bila tidak ada. */
  sedang: string | null;
};

/** Isian dialog nama: tambah data baru, atau ganti nama data yang ada. */
type Isian = { mode: "tambah" } | { mode: "gantiNama"; baris: BarisReferensi };

/**
 * Daftar satu jenis data referensi (kegiatan atau distrik tujuan), dengan
 * pencarian, status aktif, jumlah berkas, serta tambah, ganti nama,
 * nonaktifkan, dan aktifkan kembali. Tidak ada tombol hapus.
 */
export function DaftarReferensi({ jenis, daftar, jalankan, sedang }: Props) {
  const { tunggal, judul } = LABEL_REFERENSI[jenis];
  const [cari, setCari] = useState("");
  const [hanyaAktif, setHanyaAktif] = useState(false);
  const [isian, setIsian] = useState<Isian | null>(null);
  const [nonaktif, setNonaktif] = useState<BarisReferensi | null>(null);
  const idCari = useId();

  // Aktif dulu, lalu menurut nama.
  const urut = useMemo(
    () =>
      [...daftar].sort(
        (a, b) => Number(b.aktif) - Number(a.aktif) || a.nama.localeCompare(b.nama, "id"),
      ),
    [daftar],
  );
  const tampil = urut.filter(
    (d) => (!hanyaAktif || d.aktif) && (!cari.trim() || kunciNama(d.nama).includes(kunciNama(cari))),
  );
  const jumlahAktif = daftar.filter((d) => d.aktif).length;
  const sibuk = sedang !== null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{judul}</CardTitle>
        <CardDescription>
          {jumlahAktif} aktif dari {daftar.length} {tunggal}. Hanya yang aktif bisa dipilih di serah
          terima baru. {judul} nonaktif tetap tampil di berkas lama, rekap dashboard, dan filter
          Daftar Pengajuan Berkas selama masih punya berkas, dan bisa diaktifkan kembali.
        </CardDescription>
        <CardAction>
          <Button disabled={sibuk} onClick={() => setIsian({ mode: "tambah" })}>
            <Plus />
            Tambah {tunggal}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id={idCari}
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder={`Cari ${tunggal}`}
              aria-label={`Cari ${tunggal}`}
              className="pl-8"
            />
          </div>
          <Label className="flex items-center gap-2 font-normal">
            <Checkbox checked={hanyaAktif} onCheckedChange={(v) => setHanyaAktif(v === true)} />
            Hanya yang aktif
          </Label>
        </div>

        {tampil.length === 0 ? (
          <KeadaanKosong
            pesan={
              daftar.length === 0
                ? `Belum ada ${tunggal}. Tambahkan agar bisa dipilih di serah terima.`
                : `Tidak ada ${tunggal} yang cocok.`
            }
            className="rounded-xl border border-dashed border-border"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Jumlah berkas</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tampil.map((d) => {
                const kunci = (aksi: string) => `${jenis}-${aksi}-${d.id}`;
                return (
                  <TableRow key={d.id}>
                    <TableCell className="align-top font-medium whitespace-normal">{d.nama}</TableCell>
                    <TableCell className="align-top">
                      {d.aktif ? (
                        <Badge variant="secondary">Aktif</Badge>
                      ) : (
                        <Badge variant="destructive">Nonaktif</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right align-top tabular-nums">{d.jumlahBerkas}</TableCell>
                    <TableCell className="align-top">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={sibuk}
                          onClick={() => setIsian({ mode: "gantiNama", baris: d })}
                        >
                          <Pencil />
                          {sedang === kunci("gantiNama") ? "Memproses..." : "Ganti nama"}
                        </Button>
                        {d.aktif ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={sibuk}
                            onClick={() => setNonaktif(d)}
                          >
                            <PowerOff />
                            {sedang === kunci("nonaktifkan") ? "Memproses..." : "Nonaktifkan"}
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={sibuk}
                            onClick={() =>
                              void jalankan({ aksi: "aktifkan", jenis, id: d.id }, kunci("aktifkan"))
                            }
                          >
                            <Power />
                            {sedang === kunci("aktifkan") ? "Memproses..." : "Aktifkan kembali"}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <DialogNama
        jenis={jenis}
        daftar={daftar}
        isian={isian}
        onTutup={() => setIsian(null)}
        jalankan={jalankan}
        sedang={sedang}
      />

      <AlertDialog open={nonaktif !== null} onOpenChange={(buka) => !buka && setNonaktif(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nonaktifkan {tunggal}?</AlertDialogTitle>
            <AlertDialogDescription>
              {nonaktif?.nama} tidak bisa dipilih lagi untuk serah terima baru.
              {nonaktif && nonaktif.jumlahBerkas > 0
                ? ` ${nonaktif.jumlahBerkas} berkas lama tetap memakainya dan tetap tampil di rekap dan filter.`
                : ""}{" "}
              Data ini bisa diaktifkan kembali kapan saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (nonaktif) {
                  void jalankan(
                    { aksi: "nonaktifkan", jenis, id: nonaktif.id },
                    `${jenis}-nonaktifkan-${nonaktif.id}`,
                  );
                }
                setNonaktif(null);
              }}
            >
              Nonaktifkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/**
 * Dialog nama untuk tambah dan ganti nama. Nama dirapikan dan diperiksa di
 * peramban untuk pesan cepat; server memeriksa ulang. Ganti nama data yang
 * sudah dipakai berkas meminta konfirmasi berisi jumlah berkas yang ikut berubah.
 */
function DialogNama({
  jenis,
  daftar,
  isian,
  onTutup,
  jalankan,
  sedang,
}: {
  jenis: JenisReferensi;
  daftar: BarisReferensi[];
  isian: Isian | null;
  onTutup: () => void;
  jalankan: JalankanReferensi;
  sedang: string | null;
}) {
  const { tunggal } = LABEL_REFERENSI[jenis];
  const idNama = useId();
  // Isian disetel ulang setiap dialog dibuka (kunci per isian).
  const kunciIsian = isian ? (isian.mode === "tambah" ? "tambah" : `ganti-${isian.baris.id}`) : "tutup";
  const [nama, setNama] = useState({ untuk: "", nilai: "" });
  const [galat, setGalat] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const nilai = nama.untuk === kunciIsian ? nama.nilai : isian?.mode === "gantiNama" ? isian.baris.nama : "";
  const baris = isian?.mode === "gantiNama" ? isian.baris : null;
  const kunciAksi = baris ? `${jenis}-gantiNama-${baris.id}` : `${jenis}-tambah`;
  const menyimpan = sedang === kunciAksi;

  const tutup = () => {
    setNama({ untuk: "", nilai: "" });
    setGalat(null);
    setKonfirmasi(false);
    onTutup();
  };

  const kirim = async () => {
    setKonfirmasi(false);
    const hasil = await jalankan(
      baris
        ? { aksi: "gantiNama", jenis, id: baris.id, nama: nilai }
        : { aksi: "tambah", jenis, nama: nilai },
      kunciAksi,
    );
    if (hasil.ok) tutup();
    else setGalat(hasil.pesan);
  };

  const simpan = (e: React.FormEvent) => {
    e.preventDefault();
    const rapi = rapikanNama(nilai);
    const ditolak =
      baris && rapi === baris.nama ? "Nama tidak berubah." : tolakNama(jenis, rapi, daftar, baris?.id);
    if (ditolak) {
      setGalat(ditolak);
      return;
    }
    if (baris && baris.jumlahBerkas > 0) setKonfirmasi(true);
    else void kirim();
  };

  return (
    <>
      <Dialog open={isian !== null && !konfirmasi} onOpenChange={(buka) => !buka && tutup()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{baris ? `Ganti nama ${tunggal}` : `Tambah ${tunggal}`}</DialogTitle>
            <DialogDescription>
              {baris
                ? PESAN_GANTI_NAMA
                : `Nama ${tunggal} baru langsung bisa dipilih di serah terima.`}
            </DialogDescription>
          </DialogHeader>
          <form noValidate onSubmit={simpan} className="flex flex-col gap-4">
            <Field data-invalid={galat !== null}>
              <FieldLabel htmlFor={idNama}>Nama {tunggal}</FieldLabel>
              <Input
                id={idNama}
                value={nilai}
                maxLength={PANJANG_NAMA_REFERENSI + 50}
                autoComplete="off"
                aria-invalid={galat !== null}
                onChange={(e) => {
                  setNama({ untuk: kunciIsian, nilai: e.target.value });
                  setGalat(null);
                }}
              />
              {galat ? (
                <FieldError>{galat}</FieldError>
              ) : (
                <FieldDescription>
                  Spasi berlebih dirapikan otomatis. Nama tidak boleh sama dengan {tunggal} lain,
                  termasuk yang nonaktif, tanpa membedakan huruf besar kecil.
                  {baris && baris.jumlahBerkas > 0
                    ? ` Dipakai ${baris.jumlahBerkas} berkas.`
                    : ""}
                </FieldDescription>
              )}
            </Field>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>Batal</DialogClose>
              <Button type="submit" disabled={menyimpan}>
                {menyimpan ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={konfirmasi} onOpenChange={(buka) => !buka && setKonfirmasi(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ganti nama di {baris?.jumlahBerkas} berkas?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{baris?.nama}&rdquo; menjadi &ldquo;{rapikanNama(nilai)}&rdquo;. Nama baru
              ikut tampil di {baris?.jumlahBerkas} berkas yang sudah tercatat, termasuk berkas lama,
              rekap, dan filter. {PESAN_GANTI_NAMA}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Kembali</AlertDialogCancel>
            <AlertDialogAction onClick={() => void kirim()}>Ganti nama</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
