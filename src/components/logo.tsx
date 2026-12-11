import { FileText } from "lucide-react";
import { cn } from "cn";

export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <FileText className="size-4" />
      </span>
      {withText && <span>SupaDoc</span>}
    </span>
  );
}
