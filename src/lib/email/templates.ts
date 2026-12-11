export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function expiryEmail(opts: {
  kind: "upcoming" | "expired";
  title: string;
  expiresAt: string;
  name: string;
  link: string;
}) {
  const title = escapeHtml(opts.title);
  const name = escapeHtml(opts.name || "");
  const upcoming = opts.kind === "upcoming";
  const subject = upcoming ? `Tu documento "${opts.title}" está por vencer` : `Tu documento "${opts.title}" venció`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px">
  <p>Hola${name ? ` ${name}` : ""},</p>
  <p>${
    upcoming
      ? `Tu documento <strong>${title}</strong> vence el <strong>${escapeHtml(opts.expiresAt)}</strong>.`
      : `Tu documento <strong>${title}</strong> venció el <strong>${escapeHtml(opts.expiresAt)}</strong>.`
  }</p>
  <p><a href="${escapeHtml(opts.link)}">Ver documento en SupaDoc</a></p>
  <p style="color:#666;font-size:12px">Puedes desactivar estos avisos desde tu perfil.</p>
</div>`;
  return { subject, html };
}

export function documentEmail(opts: {
  senderName: string;
  title: string;
  message?: string;
  url: string;
  expiresAt: Date;
}) {
  const sender = escapeHtml(opts.senderName || "Alguien");
  const date = opts.expiresAt.toLocaleDateString("es-CL", { timeZone: "UTC" });
  const subject = `${opts.senderName || "Alguien"} compartió "${opts.title}" contigo`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px">
  <p>${sender} compartió el documento <strong>${escapeHtml(opts.title)}</strong> contigo.</p>
  ${opts.message ? `<blockquote style="border-left:3px solid #ccc;margin:0;padding-left:12px;color:#444">${escapeHtml(opts.message)}</blockquote>` : ""}
  <p><a href="${escapeHtml(opts.url)}">Abrir documento</a></p>
  <p style="color:#666;font-size:12px">Este enlace es temporal y vence el ${escapeHtml(date)}. No lo reenvíes a personas que no deban verlo.</p>
</div>`;
  return { subject, html };
}

export function groupInviteEmail(opts: { inviterName: string; groupName: string; registerUrl: string }) {
  const inviter = escapeHtml(opts.inviterName || "Alguien");
  const subject = `${opts.inviterName || "Alguien"} te invitó al grupo "${opts.groupName}" en SupaDoc`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px">
  <p>${inviter} te invitó al grupo <strong>${escapeHtml(opts.groupName)}</strong> en SupaDoc.</p>
  <p>Crea tu cuenta con este mismo correo y verifícalo: entrarás al grupo automáticamente.</p>
  <p><a href="${escapeHtml(opts.registerUrl)}">Crear mi cuenta</a></p>
</div>`;
  return { subject, html };
}
