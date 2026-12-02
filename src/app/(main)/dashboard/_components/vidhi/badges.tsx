import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { initials } from "@/lib/vidhi/people";
import { STATUS_LABEL, type Tone } from "@/lib/vidhi/tasks";
import type { PersonId, Priority, Status } from "@/lib/vidhi/types";

const STATUS_STYLE: Record<Status | "late", string> = {
  sent: "bg-blue-50 text-blue-600",
  accepted: "border-slate-200 bg-slate-50 text-slate-700",
  blocked: "bg-yellow-50 text-yellow-700",
  review: "bg-violet-50 text-violet-600",
  done: "bg-green-50 text-green-700",
  late: "bg-red-50 text-red-600",
};

export function StatusBadge({ status, overdue = false }: Readonly<{ status: Status; overdue?: boolean }>) {
  const key = overdue ? "late" : status;
  return (
    <Badge variant="outline" className={cn("h-auto gap-1.5 py-0.5", STATUS_STYLE[key])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {overdue ? "Overdue" : STATUS_LABEL[status]}
    </Badge>
  );
}

const PRIORITY_STYLE: Record<Priority, string> = {
  High: "bg-slate-900 text-white",
  Medium: "bg-slate-100 text-slate-700",
  Low: "border-slate-200 text-slate-500",
};

export function PriorityBadge({ priority }: Readonly<{ priority: Priority }>) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-auto rounded-sm px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide",
        PRIORITY_STYLE[priority],
      )}
    >
      {priority}
    </Badge>
  );
}

export const TONE_STYLE: Record<Tone, string> = {
  late: "bg-red-50 text-red-600",
  today: "bg-orange-50 text-orange-700",
  soon: "bg-blue-50 text-blue-600",
  later: "bg-slate-50 text-slate-700",
  done: "bg-green-50 text-green-700",
};

export function DuePill({ tone, children }: Readonly<{ tone: Tone; children: React.ReactNode }>) {
  return (
    <span
      className={cn("inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-medium", TONE_STYLE[tone])}
    >
      {children}
    </span>
  );
}

export function PersonAvatar({ id, className }: Readonly<{ id: PersonId; className?: string }>) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid size-7 shrink-0 place-items-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-600",
        className,
      )}
    >
      {initials(id)}
    </span>
  );
}
