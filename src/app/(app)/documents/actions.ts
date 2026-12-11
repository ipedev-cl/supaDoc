"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { parseTags, sanitizeFileName, uploadMetaSchema, type UploadMeta } from "@/lib/documents/validation";

export type PrepareResult =
  | { error: string }
  | { docId: string; signedUrl: string };

/**
 * Paso 1: valida, crea la fila del documento y devuelve una URL firmada de subida.
 * El navegador sube el archivo directo a Storage (las funciones de Vercel limitan el cuerpo a 4,5 MB).
 */
export async function prepareUpload(input: UploadMeta): Promise<PrepareResult> {
  const parsed = uploadMetaSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const m = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const docId = crypto.randomUUID();
  const path = `${user.id}/${docId}/${sanitizeFileName(m.fileName)}`;

  const { error: insertError } = await supabase.from("documents").insert({
    id: docId,
    owner_id: user.id,
    title: m.title,
    doc_type: m.docType,
    description: m.description || null,
    issued_at: m.issuedAt ?? null,
    expires_at: m.expiresAt ?? null,
    tags: parseTags(m.tags),
    storage_path: path,
    mime_type: m.mimeType,
    size_bytes: m.sizeBytes,
  });
  if (insertError) return { error: "No se pudo registrar el documento" };

  const { data, error } = await supabase.storage.from("documents").createSignedUploadUrl(path);
  if (error || !data) {
    await supabase.from("documents").delete().eq("id", docId);
    return { error: "No se pudo preparar la subida" };
  }

  return { docId, signedUrl: data.signedUrl };
}

/** Paso 2: confirma que el archivo llegó a Storage; si no, elimina la fila huérfana. */
export async function finalizeUpload(docId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("id, storage_path")
    .eq("id", docId)
    .maybeSingle();
  if (!doc?.storage_path) return { error: "Documento no encontrado" };

  const { data: exists } = await supabase.storage.from("documents").exists(doc.storage_path);
  if (!exists) {
    await supabase.from("documents").delete().eq("id", docId);
    return { error: "El archivo no se subió correctamente. Inténtalo de nuevo." };
  }

  revalidatePath("/dashboard");
  return {};
}

/** Si la subida falla en el navegador, se limpia el registro creado. */
export async function cancelUpload(docId: string) {
  const supabase = await createClient();
  await supabase.from("documents").delete().eq("id", docId);
}
