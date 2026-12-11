import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { addMember, cancelInvite, deleteGroup, removeMember, setMemberRole } from "../actions";

export const metadata = { title: "Grupo · SupaDoc" };

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: group } = await supabase.from("groups").select("id, name").eq("id", id).maybeSingle();
  if (!group) notFound();

  const { data: members } = await supabase
    .from("group_members")
    .select("user_id, role, profiles(display_name, email)")
    .eq("group_id", id)
    .order("created_at");

  const { data: invites } = await supabase
    .from("group_invites")
    .select("id, email")
    .eq("group_id", id)
    .order("created_at");

  const adminCount = members?.filter((m) => m.role === "admin").length ?? 0;
  const isAdmin = members?.some((m) => m.user_id === user!.id && m.role === "admin") ?? false;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/groups" className="text-sm underline">
          ← Grupos
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{group.name}</h1>
      </div>

      <section>
        <h2 className="mb-3 font-medium">Miembros</h2>
        <ul className="flex flex-col gap-3">
          {members?.map((m) => {
            const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
            const isSelf = m.user_id === user!.id;
            const isLastAdmin = m.role === "admin" && adminCount === 1;
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                <div className="flex-1">
                  <p className="font-medium">{profile?.display_name || profile?.email}</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {profile?.email} · {m.role === "admin" ? "Administrador" : "Miembro"}
                  </p>
                </div>
                {isLastAdmin && (
                  <span className="text-xs text-neutral-600 dark:text-neutral-400">Último administrador</span>
                )}
                {isAdmin && !isLastAdmin && (
                  <form action={setMemberRole}>
                    <input type="hidden" name="groupId" value={id} />
                    <input type="hidden" name="userId" value={m.user_id} />
                    <input type="hidden" name="role" value={m.role === "admin" ? "member" : "admin"} />
                    <Button type="submit" variant="outline" size="sm">
                      {m.role === "admin" ? "Quitar admin" : "Hacer admin"}
                    </Button>
                  </form>
                )}
                {(isAdmin || isSelf) && !isLastAdmin && (
                  <form action={removeMember}>
                    <input type="hidden" name="groupId" value={id} />
                    <input type="hidden" name="userId" value={m.user_id} />
                    <Button type="submit" variant="outline" size="sm">
                      {isSelf ? "Salir" : "Quitar"}
                    </Button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {isAdmin && (
        <>
          {invites && invites.length > 0 && (
            <section>
              <h2 className="mb-3 font-medium">Invitaciones pendientes</h2>
              <ul className="flex flex-col gap-2">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 text-sm">
                    <span className="flex-1">{i.email}</span>
                    <form action={cancelInvite}>
                      <input type="hidden" name="groupId" value={id} />
                      <input type="hidden" name="inviteId" value={i.id} />
                      <Button type="submit" variant="outline" size="sm">
                        Cancelar
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="max-w-sm">
            <h2 className="mb-3 font-medium">Añadir miembro</h2>
            <AuthForm
              action={addMember}
              submitLabel="Añadir"
              hidden={{ groupId: id }}
              fields={[{ name: "email", label: "Correo del usuario", type: "email" }]}
            />
          </section>
          <form action={deleteGroup}>
            <input type="hidden" name="groupId" value={id} />
            <Button type="submit" variant="outline" size="sm">
              Eliminar grupo
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
