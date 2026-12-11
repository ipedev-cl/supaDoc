import { timingSafeEqual } from "node:crypto";

/** Valida `Authorization: Bearer <CRON_SECRET>` (lo envía Vercel Cron) en tiempo constante. */
export function isAuthorizedCron(header: string | null, secret: string | undefined) {
  if (!secret || secret.length < 16 || !header?.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
