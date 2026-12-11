import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Mis documentos · SupaDoc" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user!.id)
    .single();

  return (
    <>
      <h1 className="text-2xl font-semibold">Hola, {profile?.display_name ?? user!.email}</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Aquí verás tus documentos. Próximamente.
      </p>
    </>
  );
}
