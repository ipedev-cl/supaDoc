"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailSchema } from "@/lib/auth/validation";
import type { FormState } from "../../(auth)/actions";
import { groupInviteEmail } from "@/lib/email/templates";
import { remainingEmailQuota, sendLogged } from "@/lib/email/send-logged";
import { headers } from "next/headers";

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
  if (!target) return inviteByEmail(supabase, groupId.data, email.data);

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

async function inviteByEmail(supabase: Awaited<ReturnType<typeof createClient>>, groupId: string, email: string): Promise<FormState> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  if ((await remainingEmailQuota(supabase, user.id)) < 1) {
    return { error: "Límite de envíos alcanzado. Inténtalo más tarde." };
  }

  const { error } = await supabase.from("group_invites").insert({ group_id: groupId, email, invited_by: user.id });
  if (error) {
    return { error: error.code === "23505" ? "Ya invitaste a esa persona" : "No tienes permiso para invitar" };
  }

  const [{ data: group }, { data: me }] = await Promise.all([
    supabase.from("groups").select("name").eq("id", groupId).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  const h = await headers();
  const origin = process.env.APP_URL ?? h.get("origin") ?? `https://${h.get("host")}`;
  const { subject, html } = groupInviteEmail({
    inviterName: me?.display_name ?? "",
    groupName: group?.name ?? "un grupo",
    registerUrl: `${origin}/register`,
  });
  const ok = await sendLogged(supabase, { senderId: user.id, kind: "group_invite", to: email, subject, html });

  revalidatePath(`/groups/${groupId}`);
  return ok
    ? { message: "Esa persona no tiene cuenta: le enviamos una invitación. Entrará al grupo al verificar su correo." }
    : { error: "Se registró la invitación, pero no se pudo enviar el correo. Avísale por otro medio." };
}

export async function cancelInvite(formData: FormData) {
  const inviteId = idSchema.safeParse(formData.get("inviteId"));
  const groupId = idSchema.safeParse(formData.get("groupId"));
  if (!inviteId.success || !groupId.success) return;
  const { supabase } = await currentUser();
  await supabase.from("group_invites").delete().eq("id", inviteId.data);
  revalidatePath(`/groups/${groupId.data}`);
}
