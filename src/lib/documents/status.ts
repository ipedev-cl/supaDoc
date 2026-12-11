export type ExpiryStatus = "sin_vencimiento" | "vigente" | "por_vencer" | "vencido";

export const DEFAULT_REMINDER_DAYS = 30;

export const EXPIRY_LABELS: Record<ExpiryStatus, string> = {
  sin_vencimiento: "Sin vencimiento",
  vigente: "Vigente",
  por_vencer: "Por vencer",
  vencido: "Vencido",
};

const DAY_MS = 24 * 60 * 60 * 1000;
const toUtcDay = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

/** Fecha de hoy como YYYY-MM-DD (UTC). */
export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** Días hasta la expiración (negativo si ya venció). */
export function daysUntil(expiresAt: string, today: string) {
  return Math.round((toUtcDay(expiresAt) - toUtcDay(today)) / DAY_MS);
}

/**
 * Estado derivado de la vigencia. Vence después de la fecha: el mismo día de expiración aún es válido.
 * `reminderDays` es la ventana de aviso (por defecto 30).
 */
export function getExpiryStatus(
  expiresAt: string | null | undefined,
  reminderDays: number | null | undefined,
  today: string,
): ExpiryStatus {
  if (!expiresAt) return "sin_vencimiento";
  const days = daysUntil(expiresAt, today);
  if (days < 0) return "vencido";
  return days <= (reminderDays ?? DEFAULT_REMINDER_DAYS) ? "por_vencer" : "vigente";
}

/** Hora actual en ms (envoltorio para usarlo desde componentes sin Date.now() directo en el render). */
export const nowMs = () => Date.now();
