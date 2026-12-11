import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { requestPasswordReset } from "../actions";

export const metadata = { title: "Recuperar contraseña · SupaDoc" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Recuperar contraseña</h1>
      <AuthForm
        action={requestPasswordReset}
        submitLabel="Enviar enlace"
        fields={[{ name: "email", label: "Correo", type: "email", autoComplete: "email" }]}
      />
      <Link href="/login" className="text-sm underline">
        Volver a iniciar sesión
      </Link>
    </>
  );
}
