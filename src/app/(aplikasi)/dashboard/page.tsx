import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { TampilanDashboard } from "./tampilan-dashboard";

export default function HalamanDashboard() {
  return (
    <HalamanAplikasi asal="/dashboard" menu="dashboard">
      {(sekarang) => <TampilanDashboard sekarang={sekarang} />}
    </HalamanAplikasi>
  );
}
