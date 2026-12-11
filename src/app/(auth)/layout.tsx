import { Suspense } from "react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <Link href="/" className="text-2xl font-bold tracking-tight">
        SupaDoc
      </Link>
      <Suspense fallback={<p className="text-sm">Cargando…</p>}>{children}</Suspense>
    </main>
  );
}
