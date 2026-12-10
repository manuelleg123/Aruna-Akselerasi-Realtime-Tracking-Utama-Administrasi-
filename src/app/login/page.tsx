import { Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormLogin } from "./form-login";

export default function HalamanLogin() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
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
            <FormLogin />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
