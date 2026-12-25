import { AlertTriangle, ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { Priority } from "@/types";

const PRIORITY_META: Record<
  Priority,
  { label: string; className: string; icon: typeof ArrowUp }
> = {
  URGENT: {
    label: "Urgent",
    className:
      "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    icon: AlertTriangle,
  },
  HIGH: {
    label: "High",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: ArrowUp,
  },
  MEDIUM: {
    label: "Medium",
    className:
      "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
    icon: Minus,
  },
  LOW: {
    label: "Low",
    className:
      "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20",
    icon: ArrowDown,
  },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${meta.className}`}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}
