"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { atLeast } from "@/lib/documents/permissions";
import { generateToken, hashToken, MAX_LINK_DAYS } from "@/lib/share/token";

export type LinkState = { error?: string; url?: string } | undefined;

const idSchema = z.string().uuid();
const createSchema = z.object({
  docId: idSchema,
  days: z.coerce.number().int().min(1, "La vigencia mínima es 1 día").max(MAX_LINK_DAYS, `La vigencia máxima es ${MAX_LINK_DAYS} días`),
  maxViews: z.coerce.number().int().min(1).max(1000).optional().or(z.literal("").transform(() => undefined)),
  allowDownload: z.string().optional(),
});

async function origin() {
  const { headers } = await import("next/headers");
  const h = await headers();
  return process.env.APP_URL ?? h.get("origin") ?? `https://${h.get("host")}`;
}

/** Crea el enlace y devuelve la URL una sola vez: en la base solo queda el hash del token. */
export async function createShareLink(_: LinkState, formData: FormData): Promise<LinkState> {
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { docId, days, maxViews, allowDownload } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: perm } = await supabase.rpc("effective_permission", { doc_id: docId, uid: user.id });
  if (!atLeast(perm, "share")) return { error: "No tienes permiso para compartir este documento" };

  const token = generateToken();
  const { error } = await supabase.from("share_links").insert({
    document_id: docId,
    token_hash: hashToken(token),
    expires_at: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
    max_views: maxViews ?? null,
    allow_download: allowDownload === "on",
    created_by: user.id,
  });
  if (error) return { error: "No se pudo crear el enlace" };

  revalidatePath(`/documents/${docId}`);
  return { url: `${await origin()}/s/${token}` };
}

export async function revokeShareLink(formData: FormData) {
  const docId = idSchema.safeParse(formData.get("docId"));
  const linkId = idSchema.safeParse(formData.get("linkId"));
  if (!docId.success || !linkId.success) return;

  const supabase = await createClient();
  await supabase.from("share_links").update({ revoked_at: new Date().toISOString() }).eq("id", linkId.data);
  revalidatePath(`/documents/${docId.data}`);
}
