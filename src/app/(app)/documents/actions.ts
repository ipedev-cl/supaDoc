"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { DOC_TYPE_VALUES } from "@/lib/documents/types";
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
    reminder_days: m.reminderDays ?? null,
    storage_path: path,
    mime_type: m.mimeType,
    size_bytes: m.sizeBytes,
  });
  if (insertError) {
    console.error("prepareUpload: insert", insertError);
    return { error: `No se pudo registrar el documento (${insertError.message})` };
  }

  const { data, error } = await supabase.storage.from("documents").createSignedUploadUrl(path);
  if (error || !data) {
    console.error("prepareUpload: signed url", error);
    await supabase.from("documents").delete().eq("id", docId);
    return { error: `No se pudo preparar la subida (${error?.message ?? "sin detalle"})` };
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

export type EditState = { error?: string; message?: string } | undefined;


const editSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Indica un título").max(200),
  docType: z.enum(DOC_TYPE_VALUES),
  description: z.string().trim().max(2000).optional(),
  issuedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  tags: z.string().optional(),
  reminderDays: z.coerce.number().int().min(0).max(365).optional().or(z.literal("")),
});

export async function updateDocument(_: EditState, formData: FormData): Promise<EditState> {
  const parsed = editSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update({
      title: d.title,
      doc_type: d.docType,
      description: d.description || null,
      issued_at: d.issuedAt || null,
      expires_at: d.expiresAt || null, // vacío = sin vencimiento
      tags: parseTags(d.tags),
      reminder_days: d.reminderDays === "" || d.reminderDays === undefined ? null : d.reminderDays,
    })
    .eq("id", d.id)
    .select("id");
  // RLS no lanza error cuando no hay permiso: simplemente no actualiza filas
  if (error || !data || data.length === 0) return { error: "No tienes permiso para editar este documento" };

  revalidatePath(`/documents/${d.id}`);
  revalidatePath("/dashboard");
  return { message: "Cambios guardados" };
}

export async function deleteDocument(formData: FormData) {
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;

  const supabase = await createClient();
  const { data: doc } = await supabase.from("documents").select("id, storage_path").eq("id", id.data).maybeSingle();
  if (!doc) return;

  // Primero el archivo (requiere permiso admin) y luego la fila; comparticiones y enlaces caen en cascada.
  if (doc.storage_path) {
    const { error } = await supabase.storage.from("documents").remove([doc.storage_path]);
    if (error) return;
  }
  const { data: deleted } = await supabase.from("documents").delete().eq("id", doc.id).select("id");
  if (!deleted || deleted.length === 0) return;

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
