/** Lee la configuración de Supabase en el servidor. Acepta ambos nombres de variable. */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured() {
  return getSupabaseEnv() !== null;
}

export const CONFIG_ERROR_MESSAGE =
  "El servicio de autenticación no está configurado. Contacta al administrador.";
