import { z } from "zod";
import { ALLOWED_MIME_TYPES, DOC_TYPE_VALUES, MAX_FILE_BYTES } from "./types";

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const uploadMetaSchema = z.object({
  title: z.string().trim().min(1, "Indica un título").max(200, "Máximo 200 caracteres"),
  docType: z.enum(DOC_TYPE_VALUES),
  description: z.string().trim().max(2000).optional(),
  issuedAt: optionalDate,
  expiresAt: optionalDate,
  tags: z.string().optional(),
  reminderDays: z.number().int().min(0, "Los días de aviso no pueden ser negativos").max(365, "Máximo 365 días de aviso").optional(),
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(ALLOWED_MIME_TYPES, { message: "Solo se permiten PDF, JPG, PNG o WEBP" }),
  sizeBytes: z
    .number()
    .int()
    .positive("El archivo está vacío")
    .max(MAX_FILE_BYTES, "El archivo supera los 50 MB"),
});

export type UploadMeta = z.infer<typeof uploadMetaSchema>;

/** "a, b ,A" -> ["a","b"] (minúsculas, sin duplicados, máx. 10). */
export function parseTags(raw: string | undefined) {
  if (!raw) return [];
  const set = new Set(
    raw
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .map((t) => t.slice(0, 30)),
  );
  return [...set].slice(0, 10);
}

/** Nombre de archivo seguro para usar en una ruta de Storage. */
export function sanitizeFileName(name: string) {
  const file = name.split(/[\\/]/).pop() ?? "";
  const dot = file.lastIndexOf(".");
  const base = dot > 0 ? file.slice(0, dot) : file;
  const ext = dot > 0 ? file.slice(dot + 1) : "";
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  const b = clean(base) || "archivo";
  const e = clean(ext).toLowerCase();
  return e ? `${b}.${e}` : b;
}
