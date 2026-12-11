"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONFIG_ERROR_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  emailSchema,
  loginSchema,
  passwordSchema,
  registerSchema,
  safeNextPath,
} from "@/lib/auth/validation";

export type FormState = { error?: string; message?: string } | undefined;

async function origin() {
  const h = await headers();
  return process.env.APP_URL ?? h.get("origin") ?? `https://${h.get("host")}`;
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: CONFIG_ERROR_MESSAGE };
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${await origin()}/auth/callback`,
    },
  });
  // Respuesta idéntica exista o no el correo: no se revelan cuentas.
  if (error && error.status !== 422 && error.status !== 400) {
    return { error: "No pudimos crear la cuenta. Inténtalo más tarde." };
  }
  return { message: "Revisa tu correo para verificar tu cuenta." };
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: CONFIG_ERROR_MESSAGE };
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Correo o contraseña incorrectos" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Correo o contraseña incorrectos" };

  redirect(safeNextPath(formData.get("next")?.toString()));
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return { error: CONFIG_ERROR_MESSAGE };
  const email = emailSchema.safeParse(formData.get("email"));
  if (email.success) {
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(email.data, {
      redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
    });
  }
  return { message: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { error: password.error.issues[0].message };
  if (password.data !== formData.get("confirm")) return { error: "Las contraseñas no coinciden" };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: "No se pudo actualizar la contraseña. El enlace pudo haber expirado." };

  redirect("/dashboard");
}

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const name = registerSchema.shape.displayName.safeParse(formData.get("displayName"));
  if (!name.success) return { error: name.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name.data })
    .eq("id", user.id);
  if (error) return { error: "No se pudo guardar el nombre" };
  return { message: "Perfil actualizado" };
}

export async function setExpiryReminders(formData: FormData) {
  const enabled = formData.get("enabled") === "true";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("profiles").update({ expiry_reminders: enabled }).eq("id", user.id);
  revalidatePath("/profile");
}
