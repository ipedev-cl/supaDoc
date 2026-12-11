import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-gradient-to-b from-secondary/60 to-background px-4 py-12">
      <Link href="/" aria-label="SupaDoc" className="text-lg">
        <Logo />
      </Link>
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5">
          <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>{children}</Suspense>
        </div>
      </div>
    </main>
  );
}
