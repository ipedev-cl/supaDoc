import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { register } from "../actions";

export const metadata = { title: "Crear cuenta · SupaDoc" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Crear cuenta</h1>
      <AuthForm
        action={register}
        submitLabel="Registrarme"
        fields={[
          { name: "displayName", label: "Nombre", autoComplete: "name" },
          { name: "email", label: "Correo", type: "email", autoComplete: "email" },
          { name: "password", label: "Contraseña (mín. 8, con letras y números)", type: "password", autoComplete: "new-password" },
        ]}
      />
      <Link href="/login" className="text-sm underline">
        Ya tengo cuenta
      </Link>
    </>
  );
}
