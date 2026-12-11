/** Limpia espacios, comillas, barra final y sufijos como /rest/v1; devuelve null si no es una URL http(s) válida. */
export function normalizeSupabaseUrl(raw: string | undefined) {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "")
    .replace(/\/(rest|auth|storage)\/v1$/, "");
  try {
    const u = new URL(cleaned);
    return u.protocol === "https:" || u.protocol === "http:" ? u.origin : null;
  } catch {
    return null;
  }
}

/** Lee la configuración de Supabase en el servidor. Acepta ambos nombres de variable. */
export function getSupabaseEnv() {
  const url = normalizeSupabaseUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
  );
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY)
    ?.trim()
    .replace(/^["']|["']$/g, "");
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured() {
  return getSupabaseEnv() !== null;
}

export const CONFIG_ERROR_MESSAGE =
  "El servicio de autenticación no está configurado. Contacta al administrador.";
