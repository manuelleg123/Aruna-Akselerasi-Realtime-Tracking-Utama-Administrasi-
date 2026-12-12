import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wadah } from "@/components/wadah";
import { FormTambahPengguna } from "./form-tambah-pengguna";
import { MatriksHakAkses } from "./matriks-hak-akses";
import { PenunjukanPejabat } from "./penunjukan-pejabat";
import { TabelPengguna } from "./tabel-pengguna";

export default function HalamanKelolaPengguna() {
  return (
    <HalamanAplikasi asal="/admin/pengguna" menu="admin">
      {() => (
        <Wadah className="flex flex-col gap-6 py-6">
          <div>
            <h2 className="text-xl font-medium">Kelola pengguna dan hak akses</h2>
            <p className="text-sm text-muted-foreground">
              Tambah pengguna, ubah role, dan atur menu yang bisa dibuka setiap role. Akses role
              Administrator tetap dan tidak bisa diubah. Di tahap ini belum membuat akun login.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tambah pengguna</CardTitle>
            </CardHeader>
            <CardContent>
              <FormTambahPengguna />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Penunjukan pejabat</CardTitle>
              <CardDescription>
                PPK dan Bendahara masing-masing hanya satu orang, dipilih dari pengguna dengan role
                Pengelola keuangan, dan tidak boleh orang yang sama. Role Pimpinan juga hanya untuk
                satu pengguna.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <PenunjukanPejabat />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Daftar pengguna</CardTitle>
              <CardDescription>
                Ubah tim dan role langsung di tabel, perubahan tersimpan otomatis. Berkas yang
                sudah tercatat tetap memakai tim saat diserahkan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TabelPengguna />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Hak akses menu per role</CardTitle>
              <CardDescription>
                Centang menu yang boleh dibuka. Lacak SPJ selalu terbuka untuk semua role karena
                setiap pegawai bisa menjadi pelaksana perjalanan dinas. Tindakan khusus seperti
                pemeriksaan PPK dan menyatakan Selesai tetap mengikuti penunjukan PPK dan
                Bendahara.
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
