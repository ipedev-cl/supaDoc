import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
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

  const remindersOff = profile?.expiry_reminders === false;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Perfil" description={profile?.email ?? user!.email ?? ""} />
      <SectionCard title="Datos personales">
        <AuthForm
          action={updateProfile}
          submitLabel="Guardar"
          fields={[{ name: "displayName", label: "Nombre visible", defaultValue: profile?.display_name ?? "" }]}
        />
      </SectionCard>
      <SectionCard
        title="Avisos de vencimiento"
        description="Te enviamos un correo cuando un documento está por vencer y cuando vence."
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Estado actual:{" "}
            <span className={remindersOff ? "font-medium text-muted-foreground" : "font-medium text-primary"}>
              {remindersOff ? "desactivados" : "activados"}
            </span>
          </p>
          <form action={setExpiryReminders}>
            <input type="hidden" name="enabled" value={remindersOff ? "true" : "false"} />
            <Button type="submit" variant="outline">
              {remindersOff ? "Activar avisos" : "Desactivar avisos"}
            </Button>
          </form>
        </div>
      </SectionCard>
    </div>
  );
}
