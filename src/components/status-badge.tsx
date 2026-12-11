import { EXPIRY_LABELS, type ExpiryStatus } from "@/lib/documents/status";

const STYLES: Record<ExpiryStatus, { badge: string; dot: string }> = {
  sin_vencimiento: {
    badge: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
  vigente: {
    badge: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  por_vencer: {
    badge: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  vencido: {
    badge: "bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300",
    dot: "bg-red-500",
  },
};

export function StatusBadge({ status }: { status: ExpiryStatus }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${s.badge}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {EXPIRY_LABELS[status]}
    </span>
  );
}
