import { HOUR } from "./format";
import { isLate, isOpen, noReply } from "./tasks";
import type { Chain, Task } from "./types";

/** The open step of a chain that is overdue or unanswered, or null if the chain is moving. */
export function stuckStep(c: Chain, tasks: Task[], now: Date): Task | null {
  const steps = c.steps.map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
  const open = steps.find(isOpen);
  if (!open) return null;
  return isLate(open, now) || noReply(open, now) ? open : null;
}

export const stuckChains = (chains: Chain[], tasks: Task[], now: Date) =>
  chains.filter((c) => stuckStep(c, tasks, now));

export interface ActivityItem {
  kind: "Escalated" | "Reminder" | "Nudge" | "Reopened";
  taskId: number;
  /** Plain text parts so the screen can bold the person. */
  who: string;
  text: string;
}

/** What Vidhi has done today, worked out from the same rules as the reminders. */
export function activityFeed(
  tasks: Task[],
  now: Date,
  firstName: (id: Task["to"]) => string,
  managerOf: (id: Task["to"]) => Task["to"] | null,
): ActivityItem[] {
  const out: ActivityItem[] = [];
  for (const t of tasks.filter(isOpen)) {
    const hours = (now.getTime() - t.created.getTime()) / HOUR;
    const mgr = managerOf(t.to);
    if (t.status === "sent" && hours >= 48 && mgr) {
      out.push({
        kind: "Escalated",
        taskId: t.id,
        who: firstName(mgr),
        text: `that ${firstName(t.to)} hasn't replied to “${t.title}”`,
      });
    } else if (t.status === "sent" && hours >= 24) {
      out.push({ kind: "Reminder", taskId: t.id, who: firstName(t.to), text: `about “${t.title}”` });
    }
    if (isLate(t, now) && t.status !== "sent") {
      out.push({ kind: "Nudge", taskId: t.id, who: firstName(t.to), text: `“${t.title}”` });
    }
    if (t.reopen) {
      out.push({
        kind: "Reopened",
        taskId: t.id,
        who: "",
        text: `“${t.title}” was reopened ${t.reopen}× after being marked done`,
      });
    }
  }
  return out;
}
