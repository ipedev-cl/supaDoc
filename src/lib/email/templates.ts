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
