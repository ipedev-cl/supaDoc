import { NextResponse, type NextRequest } from "next/server";
import { resolveShareLink } from "@/lib/share/resolve";

/** Descarga vía enlace público: solo si el enlace la permite. No cuenta como un acceso adicional. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await resolveShareLink(token, {
    consume: false,
    download: true,
    forwardedFor: request.headers.get("x-forwarded-for"),
    realIp: request.headers.get("x-real-ip"),
  });

  if (!result.ok || !result.link.allow_download) {
    return new NextResponse("Enlace no disponible", { status: result.ok ? 403 : 404 });
  }
  const res = NextResponse.redirect(result.signedUrl);
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
