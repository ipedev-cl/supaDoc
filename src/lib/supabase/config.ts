export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export const CONFIG_ERROR_MESSAGE =
  "El servicio de autenticación no está configurado. Contacta al administrador.";
