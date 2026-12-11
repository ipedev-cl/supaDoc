import { NextResponse } from "next/server";
import { normalizeSupabaseUrl } from "@/lib/supabase/config";

/** Diagnóstico de configuración. No expone valores, solo el estado de cada variable. */
export async function GET() {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  return NextResponse.json({
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    supabaseUrl: !rawUrl ? "faltante" : normalizeSupabaseUrl(rawUrl) ? "ok" : "formato inválido (debe ser https://<ref>.supabase.co)",
    supabaseKey: !rawKey ? "faltante" : rawKey.trim().length < 20 ? "demasiado corta" : "ok",
    variablesDetectadas: [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_URL",
      "SUPABASE_ANON_KEY",
    ].filter((n) => Boolean(process.env[n])),
  });
}
