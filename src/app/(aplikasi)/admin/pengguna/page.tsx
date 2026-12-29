import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { DataHalamanAruna } from "@/components/aplikasi/penyedia-data";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Wadah } from "@/components/wadah";
import { ambilDataAdmin } from "@/lib/data/basis-data";
import { TambahPengguna } from "./form-tambah-pengguna";
import { PenyediaAdmin } from "./konteks-admin";
import { MatriksHakAkses } from "./matriks-hak-akses";
import { PenunjukanAdmin, PenunjukanPejabat } from "./penunjukan-pejabat";
import { TabelPengguna } from "./tabel-pengguna";

/** Panel Admin: Daftar Pengguna, Penunjukan Pejabat, Hak Akses Menu per Role. */
export default function HalamanKelolaPengguna() {
  return (
    <HalamanAplikasi asal="/admin/pengguna" menu="admin">
      {() => <IsiKelolaPengguna />}
    </HalamanAplikasi>
  );
}

/** Pengguna dan pegawai tanpa akun dari database. Hanya untuk Administrator. */
async function IsiKelolaPengguna() {
  const { data, akun } = await ambilDataAdmin();
  return (
    <DataHalamanAruna data={data}>
      <PenyediaAdmin akun={akun}>
        <Wadah className="flex flex-col gap-6 py-6">
          <div>
            <h2 className="text-xl font-medium">Kelola pengguna dan hak akses</h2>
            <p className="text-sm text-muted-foreground">
              Tambah pengguna, ubah role, tunjuk pejabat dan Administrator, dan atur menu yang bisa
              dibuka setiap role. Semua perubahan langsung tersimpan.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Pengguna</CardTitle>
              <CardDescription>
                Ubah tim dan role langsung di tabel, perubahan tersimpan otomatis. Berkas yang sudah
                tercatat tetap memakai tim saat diserahkan. Pengguna nonaktif tidak bisa masuk dan bisa
                diaktifkan lagi; reset kata sandi dan penonaktifan mengakhiri semua sesinya.
              </CardDescription>
              <CardAction>
                <TambahPengguna />
              </CardAction>
            </CardHeader>
            <CardContent>
              <TabelPengguna />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Penunjukan Pejabat</CardTitle>
              <CardDescription>
                PPK, PPSPM, dan Bendahara masing-masing hanya satu orang, dipilih dari pengguna
                dengan role Pengelola keuangan, dan harus tiga orang berbeda. Mengubah role pejabat
                dari Pengelola keuangan mencabut penunjukannya. Administrator paling banyak dua
                orang dari pengguna mana pun; PPK, PPSPM, atau Bendahara boleh merangkap. Role
                Pimpinan hanya untuk satu pengguna.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <PenunjukanPejabat />
              </div>
              <PenunjukanAdmin />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hak Akses Menu per Role</CardTitle>
              <CardDescription>
                Centang menu yang boleh dibuka. Lacak SPJ selalu terbuka untuk semua role karena
                setiap pegawai bisa menjadi pelaksana perjalanan dinas. Tindakan khusus seperti
                pemeriksaan PPK, penerbitan SPM, dan menyatakan Selesai tetap mengikuti penunjukan
                PPK, PPSPM, dan Bendahara.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MatriksHakAkses />
            </CardContent>
          </Card>
        </Wadah>
      </PenyediaAdmin>
    </DataHalamanAruna>
  );
}
