import { EXPIRY_LABELS, type ExpiryStatus } from "@/lib/documents/status";

const STYLES: Record<ExpiryStatus, string> = {
  sin_vencimiento: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  vigente: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  por_vencer: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  vencido: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function StatusBadge({ status }: { status: ExpiryStatus }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {EXPIRY_LABELS[status]}
    </span>
  );
}
