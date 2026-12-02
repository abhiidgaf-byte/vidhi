export type PersonId = "vikram" | "ravi" | "priya" | "anil" | "meera";
export type Priority = "High" | "Medium" | "Low";
export type Status = "sent" | "accepted" | "blocked" | "review" | "done";
export type Dept = "Management" | "Accounts";
export type EventTone = "r" | "a" | "b" | "g";

export interface Person {
  id: PersonId;
  name: string;
  role: string;
  dept: Dept;
  admin?: boolean;
  mgr: PersonId | null;
}

export interface TaskEvent {
  at: Date;
  tone: EventTone;
  text: string;
}

export interface Task {
  id: number;
  title: string;
  from: PersonId;
  to: PersonId;
  prio: Priority;
  due: Date;
  status: Status;
  created: Date;
  acceptedAt: Date | null;
  submittedAt: Date | null;
  doneAt: Date | null;
  reason: string;
  /** Repeat rule, e.g. "Monthly, 7th". */
  rec: string;
  /** What proof is needed before "Mark done", e.g. "Payment UTR number". */
  proof: string;
  proofVal: string;
  reopen: number;
  /** Seeded history shown on the timeline (older than the event log). */
  events: TaskEvent[];
  chain: string | null;
  /** Who confirmed it, when that was not the asker (the asker's manager stepped in). */
  confirmedBy: PersonId | null;
  /** The next task, when this step was passed on. */
  passedTo: number | null;
}

export type AppEventType =
  | "asked"
  | "got_it"
  | "blocked"
  | "unblocked"
  | "marked_done"
  | "confirmed"
  | "reopened"
  | "passed_on"
  | "reassigned"
  | "nudged";

/** One row per action. Analytics and the timeline are built from this list. */
export interface AppEvent {
  id: number;
  taskId: number;
  actor: PersonId;
  type: AppEventType;
  at: Date;
  detail: string;
}

export interface Chain {
  id: string;
  name: string;
  steps: number[];
  /** Steps that are planned but not started yet. */
  next: [PersonId, string][];
}

export interface Booking {
  id: number;
  by: PersonId;
  with: PersonId;
  slot: Date;
  task: number | null;
  need: string;
  detail: string;
}
