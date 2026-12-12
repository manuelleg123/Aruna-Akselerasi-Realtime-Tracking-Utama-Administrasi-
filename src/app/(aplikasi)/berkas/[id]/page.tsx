import { HalamanAplikasi } from "@/components/aplikasi/halaman-aplikasi";
import { TampilanDetail } from "./tampilan-detail";

export default function HalamanDetailBerkas({ params }: PageProps<"/berkas/[id]">) {
  return (
    <HalamanAplikasi asal={params.then((p) => `/berkas/${p.id}`)} menu="register">
      {() => <IsiDetail params={params} />}
    </HalamanAplikasi>
  );
}

async function IsiDetail({ params }: Pick<PageProps<"/berkas/[id]">, "params">) {
  const { id } = await params;
  return <TampilanDetail id={decodeURIComponent(id)} />;
}
