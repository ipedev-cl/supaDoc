import { Suspense } from "react";
import { headers } from "next/headers";
import { Download } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { resolveShareLink } from "@/lib/share/resolve";

export const metadata = {
  title: "Documento compartido · SupaDoc",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

function Unavailable({ message }: { message: string }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-6 py-16 text-center">
      <h1 className="text-xl font-semibold">Enlace no disponible</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
    </main>
  );
}

async function SharedDocument({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const h = await headers();
  const result = await resolveShareLink(token, {
    consume: true,
    forwardedFor: h.get("x-forwarded-for"),
    realIp: h.get("x-real-ip"),
  });

  if (!result.ok) {
    return (
      <Unavailable
        message={
          result.reason === "rate_limited"
            ? "Demasiados intentos. Inténtalo más tarde."
            : "Este enlace no existe, venció o fue revocado."
        }
      />
    );
  }

  const { link, signedUrl } = result;
  const isPdf = link.mime_type === "application/pdf";
  const isImage = link.mime_type?.startsWith("image/");

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-6 py-8">
      <Logo />
      <h1 className="text-2xl font-semibold">{link.title}</h1>
      {link.allow_download && (
        <a
          href={`/s/${token}/download`}
          className={buttonVariants({ className: "w-fit" })}
        >
          <Download className="size-4" /> Descargar
        </a>
      )}
      {isPdf && <iframe src={signedUrl} title={link.title} className="h-[75vh] w-full rounded-xl border shadow-xs" />}
      {isImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={signedUrl} alt={link.title} className="max-h-[75vh] max-w-full rounded-lg border object-contain" />
      )}
    </main>
  );
}

export default function SharedPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<Unavailable message="Cargando…" />}>
      <SharedDocument params={params} />
    </Suspense>
  );
}
