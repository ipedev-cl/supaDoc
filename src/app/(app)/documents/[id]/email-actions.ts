"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/documents/permissions";
import { generateToken, hashToken, MAX_LINK_DAYS } from "@/lib/share/token";
import { documentEmail } from "@/lib/email/templates";
import { parseEmails, MAX_RECIPIENTS } from "@/lib/email/validation";
import { remainingEmailQuota, sendLogged } from "@/lib/email/send-logged";

export type EmailState =
  | { error?: string; message?: string; failed?: { email: string; url: string }[] }
  | undefined;

const schema = z.object({
  docId: z.string().uuid(),
  recipients: z.string().min(1, "Indica al menos un correo"),
  message: z.string().trim().max(500, "El mensaje admite hasta 500 caracteres").optional(),
  days: z.coerce.number().int().min(1, "La vigencia mínima es 1 día").max(MAX_LINK_DAYS, `La vigencia máxima es ${MAX_LINK_DAYS} días`),
  allowDownload: z.string().optional(),
});

export async function sendDocumentByEmail(_: EmailState, formData: FormData): Promise<EmailState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { docId, recipients, message, days, allowDownload } = parsed.data;

  const { valid, invalid } = parseEmails(recipients);
  if (invalid.length > 0) return { error: `Correo inválido: ${invalid.join(", ")}` };
  if (valid.length === 0) return { error: "Indica al menos un correo" };
  if (valid.length > MAX_RECIPIENTS) return { error: `Máximo ${MAX_RECIPIENTS} destinatarios por envío` };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perm } = await supabase.rpc("effective_permission", { doc_id: docId, uid: user.id });
  if (!atLeast(perm, "share")) return { error: "No tienes permiso para compartir este documento" };

  const remaining = await remainingEmailQuota(supabase, user.id);
  if (valid.length > remaining) {
    return { error: `Límite de envíos alcanzado. Te quedan ${remaining} en esta hora.` };
  }

  const [{ data: doc }, { data: me }] = await Promise.all([
    supabase.from("documents").select("title").eq("id", docId).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  if (!doc) return { error: "Documento no encontrado" };

  const h = await headers();
  const origin = process.env.APP_URL ?? h.get("origin") ?? `https://${h.get("host")}`;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const failed: { email: string; url: string }[] = [];
  let sent = 0;

  for (const email of valid) {
    // Un enlace por destinatario: se puede revocar o limitar de forma independiente.
    const token = generateToken();
    const { error } = await supabase.from("share_links").insert({
      document_id: docId,
      token_hash: hashToken(token),
      expires_at: expiresAt.toISOString(),
      allow_download: allowDownload === "on",
      created_by: user.id,
    });
    if (error) {
      return { error: "No se pudo crear el enlace temporal" };
    }

    const url = `${origin}/s/${token}`;
    const { subject, html } = documentEmail({
      senderName: me?.display_name ?? "",
      title: doc.title,
      message: message || undefined,
      url,
      expiresAt,
    });
    const ok = await sendLogged(supabase, { senderId: user.id, documentId: docId, kind: "document", to: email, subject, html });
    if (ok) sent++;
    else failed.push({ email, url }); // el enlace no se pierde: se entrega aquí para copiarlo
  }

  revalidatePath(`/documents/${docId}`);
  if (failed.length > 0) {
    return {
      error: `No se pudo enviar a: ${failed.map((f) => f.email).join(", ")}. Puedes reintentar o copiar el enlace.`,
      message: sent > 0 ? `Enviado a ${sent} destinatario(s).` : undefined,
      failed,
    };
  }
  return { message: `Enviado a ${sent} destinatario(s).` };
}

/** Reintenta un envío fallido: crea un enlace nuevo (3 días, solo ver) y lo envía al mismo destinatario. */
export async function retryDocumentEmail(formData: FormData) {
  const docId = formData.get("docId")?.toString() ?? "";
  const recipient = formData.get("recipient")?.toString() ?? "";
  const fd = new FormData();
  fd.set("docId", docId);
  fd.set("recipients", recipient);
  fd.set("days", "3");
  await sendDocumentByEmail(undefined, fd);
}
