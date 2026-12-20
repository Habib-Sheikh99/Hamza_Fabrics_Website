import { cn } from "@/utils/cn";
import { statusTone } from "../labels";

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
        statusTone[status] ?? "bg-foreground/10 text-foreground/70",
      )}
    >
      {label}
    </span>
  );
}
