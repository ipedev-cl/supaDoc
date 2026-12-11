export const DOC_TYPES = [
  { value: "certificado_medico", label: "Certificado médico" },
  { value: "licencia_medica", label: "Licencia médica" },
  { value: "receta", label: "Receta" },
  { value: "certificado_educacional", label: "Certificado educacional" },
  { value: "licencia_conducir", label: "Licencia de conducir" },
  { value: "permiso_circulacion", label: "Permiso de circulación" },
  { value: "otro", label: "Otro" },
] as const;

export type DocType = (typeof DOC_TYPES)[number]["value"];

export const DOC_TYPE_VALUES = DOC_TYPES.map((t) => t.value) as [DocType, ...DocType[]];

export const docTypeLabel = (v: string) => DOC_TYPES.find((t) => t.value === v)?.label ?? v;

export const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
