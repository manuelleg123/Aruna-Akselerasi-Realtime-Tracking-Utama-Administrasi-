import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { TampilanLacak } from "./tampilan-lacak";

export default function HalamanLacak() {
  return (
    <HalamanAplikasi asal="/lacak" menu="lacak">
      {() => <TampilanLacak />}
    </HalamanAplikasi>
  );
}
