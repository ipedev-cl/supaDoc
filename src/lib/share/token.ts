import { createHash, randomBytes } from "node:crypto";

/** Token aleatorio de 32 bytes (256 bits) en base64url: no predecible. */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}

/** Solo se guarda este hash (SHA-256 en hex); el token en claro nunca se persiste. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Los tokens válidos son base64url de 43 caracteres; evita consultas con basura. */
export function isWellFormedToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export const MAX_LINK_DAYS = 30;
export const RATE_LIMIT_FAILURES = 10;
export const RATE_LIMIT_WINDOW_SECONDS = 600;

/** Origen del visitante para limitar intentos fallidos (hash, sin guardar la IP en claro). */
export function clientKey(forwardedFor: string | null, realIp: string | null) {
  const ip = (forwardedFor?.split(",")[0] ?? realIp ?? "unknown").trim();
  return `share:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
}
