import "server-only";

export type Email = { to: string | string[]; subject: string; html: string };

/** Envía un correo con la API REST de Resend. Lanza un error si el proveedor lo rechaza. */
export async function sendEmail({ to, subject, html }: Email) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Falta RESEND_API_KEY o RESEND_FROM_EMAIL");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend respondió ${res.status}: ${detail.slice(0, 200)}`);
  }
}
