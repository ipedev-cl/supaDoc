import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./send";
import { HOURLY_EMAIL_LIMIT } from "./validation";

type Kind = "document" | "group_invite";

/** Cuántos envíos le quedan al usuario en la última hora. */
export async function remainingEmailQuota(supabase: SupabaseClient, userId: string) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("email_logs")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", userId)
    .gte("created_at", since);
  return Math.max(0, HOURLY_EMAIL_LIMIT - (count ?? 0));
}

/** Envía y registra el resultado (enviado o fallido). Devuelve true si el proveedor aceptó el correo. */
export async function sendLogged(
  supabase: SupabaseClient,
  opts: {
    senderId: string;
    documentId?: string;
    kind: Kind;
    to: string;
    subject: string;
    html: string;
  },
) {
  let error: string | undefined;
  try {
    await sendEmail({ to: opts.to, subject: opts.subject, html: opts.html });
  } catch (e) {
    error = e instanceof Error ? e.message : "Error desconocido";
    console.error("sendLogged falló", opts.kind, error);
  }
  await supabase.from("email_logs").insert({
    sender_id: opts.senderId,
    document_id: opts.documentId ?? null,
    recipient: opts.to,
    kind: opts.kind,
    status: error ? "failed" : "sent",
    error: error ? error.slice(0, 300) : null,
  });
  return !error;
}
