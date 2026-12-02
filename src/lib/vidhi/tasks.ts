import { dayDiff, HOUR } from "./format";
import { firstName, getFounder, getPerson, isAdmin } from "./people";
import type { PersonId, Priority, Status, Task } from "./types";

export const STATUS_LABEL: Record<Status, string> = {
  sent: "Awaiting reply",
  accepted: "In progress",
  blocked: "Blocked",
  review: "Waiting for confirmation",
  done: "Done",
};

export const PRIORITY_RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };

export const isOpen = (t: Task) => t.status !== "done";

/** Overdue = open, not waiting for confirmation, and past its deadline. */
export const isLate = (t: Task, now: Date) => isOpen(t) && t.status !== "review" && t.due < now;

export const noReply = (t: Task, now: Date) => t.status === "sent" && now.getTime() - t.created.getTime() >= 24 * HOUR;

export type Tone = "done" | "late" | "today" | "soon" | "later";

/** Red = overdue, orange = due today, blue = coming up, green = done. */
export function tone(t: Task, now: Date): Tone {
  if (t.status === "done") return "done";
  if (isLate(t, now)) return "late";
  const k = dayDiff(t.due, now);
  if (k === 0) return "today";
  return k <= 2 ? "soon" : "later";
}

/** Priority first (High, Medium, Low), then the earliest deadline. */
export const byPriorityThenDue = (a: Task, b: Task) =>
  PRIORITY_RANK[a.prio] - PRIORITY_RANK[b.prio] || a.due.getTime() - b.due.getTime();

export const GROUP_ORDER = ["Overdue", "Today", "Tomorrow or the day after", "Next week"] as const;
export type GroupName = (typeof GROUP_ORDER)[number];

export function groupTasks(list: Task[], now: Date): Record<GroupName, Task[]> {
  const g: Record<GroupName, Task[]> = { Overdue: [], Today: [], "Tomorrow or the day after": [], "Next week": [] };
  for (const t of list.filter(isOpen)) {
    const k = dayDiff(t.due, now);
    if (isLate(t, now)) g.Overdue.push(t);
    else if (k <= 0) g.Today.push(t);
    else if (k <= 2) g["Tomorrow or the day after"].push(t);
    else g["Next week"].push(t);
  }
  for (const k of GROUP_ORDER) g[k].sort(byPriorityThenDue);
  return g;
}

/** The small grey line under the status badge: reminders, escalation, reopen count. */
export function flagFor(t: Task, now: Date): string {
  if (!isOpen(t)) return "";
  const h = (now.getTime() - t.created.getTime()) / HOUR;
  if (t.status === "sent" && h >= 48) {
    const founder = getFounder();
    const text = t.to === founder.id ? "reminded twice" : `${firstName(founder.id)} alerted`;
    return `No reply ${Math.floor(h / 24)}d · ${text}`;
  }
  if (t.status === "sent" && h >= 24) return "Reminder sent";
  if (t.status === "review") return `Waiting on ${firstName(t.from)} to confirm`;
  if (t.reopen) return `Reopened ${t.reopen}×`;
  if (isLate(t, now)) return "Daily nudge on";
  return "";
}

export type TaskAction = "got" | "block" | "unblock" | "done" | "pass" | "confirm" | "reopen" | "nudge";

const CONFIRM_BACKUP_AFTER = 24 * HOUR;

/** The asker's manager may confirm or reopen when the asker has not acted 24 hours after "Mark done". */
export function managerCanStepIn(t: Task, me: PersonId, now: Date): boolean {
  if (t.status !== "review" || !t.submittedAt) return false;
  if (getPerson(t.from).mgr !== me) return false;
  return now.getTime() - t.submittedAt.getTime() >= CONFIRM_BACKUP_AFTER;
}

/** Which buttons a person sees on a task. The one place that decides it. */
export function actionsFor(t: Task, me: PersonId, now: Date): TaskAction[] {
  const mine = t.to === me;
  const asker = t.from === me;
  if (mine) {
    if (t.status === "sent") return ["got", "block"];
    if (t.status === "accepted") return ["done", "pass"];
    if (t.status === "blocked") return ["unblock"];
  }
  if (t.status === "review" && (asker || managerCanStepIn(t, me, now))) return ["confirm", "reopen"];
  // A step that was passed on can still be reopened by whoever asked for it.
  if (asker && t.status === "done" && t.passedTo !== null) return ["reopen"];
  if (asker && isOpen(t)) return ["nudge"];
  return [];
}

/** Only the founder can reassign, and only while the ask is still with its owner. */
export const canReassign = (t: Task, me: PersonId) =>
  isAdmin(me) && (t.status === "sent" || t.status === "accepted" || t.status === "blocked");

export const isDoneThisWeek = (t: Task, now: Date) =>
  t.status === "done" && !!t.doneAt && now.getTime() - t.doneAt.getTime() < 7 * 24 * HOUR;
