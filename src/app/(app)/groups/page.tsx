import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
import { createClient } from "@/lib/supabase/server";
import { createGroup } from "./actions";

export const metadata = { title: "Grupos · SupaDoc" };

export default async function GroupsPage() {
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id, name").order("name");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Grupos" description="Agrupa personas para compartir documentos de una sola vez." />

      <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
        <section>
          {groups && groups.length > 0 ? (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
              {groups.map((g) => (
                <li key={g.id}>
                  <Link href={`/groups/${g.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <Users className="size-4" />
                    </span>
                    <span className="flex-1 font-medium">{g.name}</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<Users className="size-5" />}
              title="Aún no perteneces a ningún grupo"
              description="Crea uno y añade a las personas con las que compartes documentos."
            />
          )}
        </section>

        <SectionCard title="Crear grupo" className="h-fit">
          <AuthForm action={createGroup} submitLabel="Crear grupo" fields={[{ name: "name", label: "Nombre del grupo" }]} />
        </SectionCard>
      </div>
    </div>
  );
}
