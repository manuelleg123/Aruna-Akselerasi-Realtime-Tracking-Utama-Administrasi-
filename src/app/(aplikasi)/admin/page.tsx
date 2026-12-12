import { redirect } from "next/navigation";

/** Panel admin kini berada di Kelola pengguna. */
export default function HalamanAdmin() {
  redirect("/admin/pengguna");
}
