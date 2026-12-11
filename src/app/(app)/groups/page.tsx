import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";
import { createGroup } from "./actions";

export const metadata = { title: "Grupos · SupaDoc" };

export default async function GroupsPage() {
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id, name").order("name");

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Grupos</h1>

      <section className="max-w-sm">
        <h2 className="mb-3 font-medium">Crear grupo</h2>
        <AuthForm
          action={createGroup}
          submitLabel="Crear"
          fields={[{ name: "name", label: "Nombre del grupo" }]}
        />
      </section>

      <section>
        <h2 className="mb-3 font-medium">Mis grupos</h2>
        {groups && groups.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {groups.map((g) => (
              <li key={g.id}>
                <Link href={`/groups/${g.id}`} className="underline">
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-600 dark:text-neutral-400">Aún no perteneces a ningún grupo.</p>
        )}
      </section>
    </div>
  );
}
