"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailSchema } from "@/lib/auth/validation";
import type { FormState } from "../../(auth)/actions";

const nameSchema = z.string().trim().min(1, "Indica un nombre").max(80, "Máximo 80 caracteres");
const idSchema = z.string().uuid();

async function currentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createGroup(_: FormState, formData: FormData): Promise<FormState> {
  const name = nameSchema.safeParse(formData.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };

  const { supabase, user } = await currentUser();
  const { data, error } = await supabase
    .from("groups")
    .insert({ name: name.data, created_by: user.id })
    .select("id")
    .single();
  if (error || !data) return { error: "No se pudo crear el grupo" };

  redirect(`/groups/${data.id}`);
}

export async function addMember(_: FormState, formData: FormData): Promise<FormState> {
  const groupId = idSchema.safeParse(formData.get("groupId"));
  const email = emailSchema.safeParse(formData.get("email"));
  if (!groupId.success) return { error: "Grupo inválido" };
  if (!email.success) return { error: email.error.issues[0].message };

  const { supabase } = await currentUser();
  const { data: found } = await supabase.rpc("lookup_user_by_email", { p_email: email.data });
  const target = found?.[0];
  if (!target) return { error: "No hay un usuario registrado con ese correo" };

  const { error } = await supabase
    .from("group_members")
    .insert({ group_id: groupId.data, user_id: target.id });
  if (error) {
    return {
      error: error.code === "23505" ? "Esa persona ya es miembro" : "No tienes permiso para añadir miembros",
    };
  }

  revalidatePath(`/groups/${groupId.data}`);
  return { message: `${target.display_name || email.data} se añadió al grupo` };
}

export async function removeMember(formData: FormData) {
  const groupId = idSchema.safeParse(formData.get("groupId"));
  const userId = idSchema.safeParse(formData.get("userId"));
  if (!groupId.success || !userId.success) return;

  const { supabase, user } = await currentUser();
  await supabase.from("group_members").delete().eq("group_id", groupId.data).eq("user_id", userId.data);

  if (userId.data === user.id) redirect("/groups");
  revalidatePath(`/groups/${groupId.data}`);
}

export async function setMemberRole(formData: FormData) {
  const groupId = idSchema.safeParse(formData.get("groupId"));
  const userId = idSchema.safeParse(formData.get("userId"));
  const role = z.enum(["admin", "member"]).safeParse(formData.get("role"));
  if (!groupId.success || !userId.success || !role.success) return;

  const { supabase } = await currentUser();
  await supabase
    .from("group_members")
    .update({ role: role.data })
    .eq("group_id", groupId.data)
    .eq("user_id", userId.data);
  revalidatePath(`/groups/${groupId.data}`);
}

export async function deleteGroup(formData: FormData) {
  const groupId = idSchema.safeParse(formData.get("groupId"));
  if (!groupId.success) return;
  const { supabase } = await currentUser();
  await supabase.from("groups").delete().eq("id", groupId.data);
  redirect("/groups");
}
