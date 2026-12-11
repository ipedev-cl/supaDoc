import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { setExpiryReminders, updateProfile } from "../../(auth)/actions";

export const metadata = { title: "Perfil · SupaDoc" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  type Profile = { display_name: string; email: string; expiry_reminders?: boolean };
  let { data: profile } = (await supabase
    .from("profiles")
    .select("display_name, email, expiry_reminders")
    .eq("id", user!.id)
    .single()) as { data: Profile | null };
  if (!profile) {
    // La columna expiry_reminders puede no existir si falta aplicar la última migración.
    profile = (
      await supabase.from("profiles").select("display_name, email").eq("id", user!.id).single()
    ).data as Profile | null;
  }

  return (
    <div className="flex max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Perfil</h1>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{profile?.email ?? user!.email}</p>
      <AuthForm
        action={updateProfile}
        submitLabel="Guardar"
        fields={[
          { name: "displayName", label: "Nombre visible", defaultValue: profile?.display_name ?? "" },
        ]}
      />
      <section className="mt-4 flex flex-col gap-2">
        <h2 className="font-medium">Avisos de vencimiento</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Te enviamos un correo cuando un documento está por vencer y cuando vence.
          Estado actual: {profile?.expiry_reminders === false ? "desactivados" : "activados"}.
        </p>
        <form action={setExpiryReminders}>
          <input type="hidden" name="enabled" value={profile?.expiry_reminders === false ? "true" : "false"} />
          <Button type="submit" variant="outline" size="sm">
            {profile?.expiry_reminders === false ? "Activar avisos" : "Desactivar avisos"}
          </Button>
        </form>
      </section>
    </div>
  );
}
