export const PERMISSION_ORDER = ["view", "download", "edit", "share", "admin"] as const;
export type Permission = (typeof PERMISSION_ORDER)[number];

export function atLeast(p: string | null | undefined, min: Permission) {
  if (!p) return false;
  return PERMISSION_ORDER.indexOf(p as Permission) >= PERMISSION_ORDER.indexOf(min);
}
