import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { CONFIG_ERROR_MESSAGE } from "@/lib/supabase/config";
import { login } from "../actions";

export const metadata = { title: "Iniciar sesión · SupaDoc" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <>
      <h1 className="text-xl font-semibold">Iniciar sesión</h1>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error === "config"
            ? CONFIG_ERROR_MESSAGE
            : "El enlace no es válido o expiró. Inténtalo de nuevo."}
        </p>
      )}
      <AuthForm
        action={login}
        submitLabel="Entrar"
        hidden={next ? { next } : undefined}
        fields={[
          { name: "email", label: "Correo", type: "email", autoComplete: "email" },
          { name: "password", label: "Contraseña", type: "password", autoComplete: "current-password" },
        ]}
      />
      <div className="flex flex-col gap-1 text-sm">
        <Link href="/forgot-password" className="underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <Link href="/register" className="underline">
          Crear una cuenta
        </Link>
      </div>
    </>
  );
}
