export const PERMISSION_ORDER = ["view", "download", "edit", "share", "admin"] as const;
export type Permission = (typeof PERMISSION_ORDER)[number];

export function atLeast(p: string | null | undefined, min: Permission) {
  if (!p) return false;
  return PERMISSION_ORDER.indexOf(p as Permission) >= PERMISSION_ORDER.indexOf(min);
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  view: "Ver",
  download: "Descargar",
  edit: "Editar",
  share: "Compartir",
  admin: "Administrar",
};

/** Permisos que un usuario puede otorgar: hasta su propio nivel (sin escalada). */
export function grantablePermissions(mine: string | null | undefined): Permission[] {
  const idx = PERMISSION_ORDER.indexOf(mine as Permission);
  return idx < 0 ? [] : PERMISSION_ORDER.slice(0, idx + 1);
}
