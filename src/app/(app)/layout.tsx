import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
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
      <header className="flex items-center justify-between border-b px-6 py-3">
        <nav className="flex items-center gap-4">
          <Link href="/dashboard" className="font-bold">
            SupaDoc
          </Link>
          <Link href="/documents/new" className="text-sm underline">
            Subir
          </Link>
          <Link href="/shared" className="text-sm underline">
            Compartidos
          </Link>
          <Link href="/groups" className="text-sm underline">
            Grupos
          </Link>
          <Link href="/profile" className="text-sm underline">
            Perfil
          </Link>
        </nav>
        <form action={logout}>
          <Button type="submit" variant="outline" size="sm">
            Cerrar sesión
          </Button>
        </form>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">
        <Suspense fallback={<p className="text-sm">Cargando…</p>}>
          <Session>{children}</Session>
        </Suspense>
      </main>
    </div>
  );
}
