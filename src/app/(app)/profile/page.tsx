import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";
import { updateProfile } from "../../(auth)/actions";

export const metadata = { title: "Perfil · SupaDoc" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, email")
    .eq("id", user!.id)
    .single();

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
    </div>
  );
}
