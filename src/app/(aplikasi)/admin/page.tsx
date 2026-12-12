import { redirect } from "next/navigation";

/** Panel Admin berisi kelola pengguna dan hak akses. */
export default function HalamanAdmin() {
  redirect("/admin/pengguna");
}
