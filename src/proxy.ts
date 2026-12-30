import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Pengecekan cepat (optimistis): hanya melihat ada tidaknya cookie sesi.
 * Validasi sesi dan peran yang sebenarnya dilakukan di server lewat
 * `src/lib/sesi.ts` pada setiap halaman dan server action.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const { pathname, search } = request.nextUrl;
    const url = new URL("/login", request.url);
    // Alamat awal tidak perlu dibawa: tujuan bawaan setelah login sudah "/".
    if (pathname !== "/" || search) url.searchParams.set("callbackURL", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Halaman yang wajib login.
  matcher: [
    "/",
    "/dashboard/:path*",
    "/register/:path*",
    "/berkas/:path*",
    "/serah-terima/:path*",
    "/lacak/:path*",
    "/referensi/:path*",
    "/admin/:path*",
    "/ganti-sandi/:path*",
    "/akun-ditolak/:path*",
  ],
};
