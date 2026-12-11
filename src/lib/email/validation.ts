import { emailSchema } from "@/lib/auth/validation";

export const MAX_RECIPIENTS = 5;
/** Envíos (destinatarios) permitidos por usuario en una hora. */
export const HOURLY_EMAIL_LIMIT = 20;

/** Separa por coma, punto y coma, espacios o saltos de línea; normaliza, deduplica y valida. */
export function parseEmails(raw: string) {
  const parts = raw
    .split(/[\s,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const p of parts) {
    const r = emailSchema.safeParse(p);
    if (r.success) {
      if (!valid.includes(r.data)) valid.push(r.data);
    } else if (!invalid.includes(p)) {
      invalid.push(p);
    }
  }
  return { valid, invalid };
}
