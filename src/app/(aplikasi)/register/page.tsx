import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { TampilanRegister } from "./tampilan-register";

export default function HalamanRegister() {
  return (
    <HalamanAplikasi asal="/register" menu="register">
      {(sekarang) => <TampilanRegister sekarang={sekarang} />}
    </HalamanAplikasi>
  );
}
