"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailSchema } from "@/lib/auth/validation";
import { atLeast, grantablePermissions, PERMISSION_ORDER } from "@/lib/documents/permissions";

export type ShareState = { error?: string; message?: string } | undefined;

const permissionSchema = z.enum(PERMISSION_ORDER);
const idSchema = z.string().uuid();

async function context(docId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: mine } = await supabase.rpc("effective_permission", { doc_id: docId, uid: user.id });
  return { supabase, user, mine };
}

export async function shareDocument(_: ShareState, formData: FormData): Promise<ShareState> {
  const docId = idSchema.safeParse(formData.get("docId"));
  const permission = permissionSchema.safeParse(formData.get("permission"));
  const kind = z.enum(["user", "group"]).safeParse(formData.get("kind"));
  if (!docId.success || !permission.success || !kind.success) return { error: "Datos inválidos" };

  const { supabase, user, mine } = await context(docId.data);
  if (!atLeast(mine, "share")) return { error: "No tienes permiso para compartir este documento" };
  if (!grantablePermissions(mine).includes(permission.data)) {
    return { error: "No puedes otorgar un permiso superior al tuyo" };
  }

  let grantee: { grantee_user_id: string } | { grantee_group_id: string };
  if (kind.data === "user") {
    const email = emailSchema.safeParse(formData.get("email"));
    if (!email.success) return { error: email.error.issues[0].message };
    const { data: found } = await supabase.rpc("lookup_user_by_email", { p_email: email.data });
    const target = found?.[0];
    if (!target) return { error: "No hay un usuario registrado con ese correo" };
    if (target.id === user.id) return { error: "Ya eres el propietario o tienes acceso" };
    grantee = { grantee_user_id: target.id };
  } else {
    const groupId = idSchema.safeParse(formData.get("groupId"));
    if (!groupId.success) return { error: "Elige un grupo" };
    // Solo grupos a los que perteneces (RLS devuelve únicamente esos)
    const { data: group } = await supabase.from("groups").select("id").eq("id", groupId.data).maybeSingle();
    if (!group) return { error: "Grupo no encontrado" };
    grantee = { grantee_group_id: group.id };
  }

  const { error } = await supabase
    .from("document_shares")
    .insert({ document_id: docId.data, permission: permission.data, created_by: user.id, ...grantee });
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "Ya tiene acceso. Cambia su permiso en la lista."
          : "No se pudo compartir el documento",
    };
  }

  revalidatePath(`/documents/${docId.data}`);
  return { message: "Documento compartido" };
}

export async function changeShare(formData: FormData) {
  const docId = idSchema.safeParse(formData.get("docId"));
  const shareId = idSchema.safeParse(formData.get("shareId"));
  const permission = permissionSchema.safeParse(formData.get("permission"));
  if (!docId.success || !shareId.success || !permission.success) return;

  const { supabase, mine } = await context(docId.data);
  if (!grantablePermissions(mine).includes(permission.data)) return;
  await supabase.from("document_shares").update({ permission: permission.data }).eq("id", shareId.data);
  revalidatePath(`/documents/${docId.data}`);
}

export async function revokeShare(formData: FormData) {
  const docId = idSchema.safeParse(formData.get("docId"));
  const shareId = idSchema.safeParse(formData.get("shareId"));
  if (!docId.success || !shareId.success) return;

  const { supabase } = await context(docId.data);
  await supabase.from("document_shares").delete().eq("id", shareId.data);
  revalidatePath(`/documents/${docId.data}`);
  revalidatePath("/shared");
}
