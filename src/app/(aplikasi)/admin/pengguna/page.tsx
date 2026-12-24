import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Wadah } from "@/components/wadah";
import { TambahPengguna } from "./form-tambah-pengguna";
import { MatriksHakAkses } from "./matriks-hak-akses";
import { PenunjukanAdmin, PenunjukanPejabat } from "./penunjukan-pejabat";
import { TabelPengguna } from "./tabel-pengguna";

/** Panel Admin: Daftar Pengguna, Penunjukan Pejabat, Hak Akses Menu per Role. */
export default function HalamanKelolaPengguna() {
  return (
    <HalamanAplikasi asal="/admin/pengguna" menu="admin">
      {() => (
        <Wadah className="flex flex-col gap-6 py-6">
          <div>
            <h2 className="text-xl font-medium">Kelola pengguna dan hak akses</h2>
            <p className="text-sm text-muted-foreground">
              Tambah pengguna, ubah role, tunjuk pejabat dan Administrator, dan atur menu yang bisa
              dibuka setiap role. Di tahap ini belum membuat akun login.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Daftar Pengguna</CardTitle>
              <CardDescription>
                Ubah tim dan role langsung di tabel, perubahan tersimpan otomatis. Berkas yang sudah
                tercatat tetap memakai tim saat diserahkan.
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
      )}
    </HalamanAplikasi>
  );
}
