import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../(auth)/actions";

async function Session({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <>{children}</>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4 sm:px-6">
          <Link href="/dashboard" aria-label="SupaDoc">
            <Logo />
          </Link>
          <div className="min-w-0 flex-1">
            <Suspense fallback={null}>
              <NavLinks />
            </Suspense>
          </div>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm" aria-label="Cerrar sesión">
              <LogOut />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>
          <Session>{children}</Session>
        </Suspense>
      </main>
    </div>
  );
}
