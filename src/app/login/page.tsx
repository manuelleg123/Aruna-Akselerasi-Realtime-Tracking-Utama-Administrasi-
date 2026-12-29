import { Suspense } from "react";
import { LatarPublik } from "@/components/latar-publik";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormLogin } from "./form-login";
import { PemberitahuanLogin } from "./pemberitahuan-login";

export default function HalamanLogin() {
  return (
    <LatarPublik>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Masuk ke ARUNA</CardTitle>
          <CardDescription>
            Gunakan username dan kata sandi yang diberikan admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* useSearchParams membaca URL saat request, jadi perlu Suspense. */}
          <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat form...</p>}>
            <PemberitahuanLogin />
            <FormLogin />
          </Suspense>
        </CardContent>
      </Card>
    </LatarPublik>
  );
}
