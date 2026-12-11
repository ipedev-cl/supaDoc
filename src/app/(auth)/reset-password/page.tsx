import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/server";
import { updatePassword } from "../actions";

export const metadata = { title: "Nueva contraseña · SupaDoc" };

export default async function ResetPasswordPage() {
  // Se llega aquí con la sesión temporal creada por /auth/callback.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=invalid_link");

  return (
    <>
      <h1 className="text-xl font-semibold">Nueva contraseña</h1>
      <AuthForm
        action={updatePassword}
        submitLabel="Guardar contraseña"
        fields={[
          { name: "password", label: "Nueva contraseña", type: "password", autoComplete: "new-password" },
          { name: "confirm", label: "Repetir contraseña", type: "password", autoComplete: "new-password" },
        ]}
      />
    </>
  );
}
