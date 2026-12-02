import type { PersonId } from "@/lib/vidhi/types";

/**
 * Sample history for the admin screens. In step 3 these come from `task_events`.
 * Open counts, overdue counts and the founder's live queue are NOT here: they are computed from the store.
 */

/** On-time %, pickup time, tasks done in 30 days. */
export const PERF: Record<PersonId, { onTime: number; pickup: string; pickupHours: number; done: number }> = {
  vikram: { onTime: 78, pickup: "14h", pickupHours: 14, done: 26 },
  ravi: { onTime: 83, pickup: "9h", pickupHours: 9, done: 24 },
  priya: { onTime: 88, pickup: "4h", pickupHours: 4, done: 22 },
  anil: { onTime: 66, pickup: "6h", pickupHours: 6, done: 15 },
  meera: { onTime: 91, pickup: "3h", pickupHours: 3, done: 27 },
};

/** % of tasks marked done that the requester sent back. */
export const REOPEN: Record<PersonId, number> = { vikram: 0, ravi: 4, priya: 5, anil: 13, meera: 3 };

/** Last 6 weeks: [on time, late]. */
export const WEEKS: Record<string, [number, number][]> = {
  anil: [
    [2, 2],
    [3, 2],
    [2, 1],
    [3, 3],
    [2, 2],
    [2, 2],
  ],
  ravi: [
    [4, 1],
    [4, 1],
    [5, 1],
    [3, 2],
    [4, 1],
    [4, 1],
  ],
  _: [
    [5, 1],
    [5, 0],
    [4, 1],
    [5, 0],
    [5, 1],
    [4, 0],
  ],
};
export const WEEK_LABELS = ["5 wks ago", "4 wks ago", "3 wks ago", "2 wks ago", "Last week", "This week"];

export const TREND: Record<string, number[]> = {
  ravi: [78, 80, 79, 82, 81, 83],
  priya: [84, 85, 88, 86, 87, 88],
  anil: [75, 72, 70, 69, 67, 66],
  meera: [86, 88, 89, 90, 90, 91],
};

/** 12 weekly points, oldest first. Labels are "weeks ago" so they stay current. */
export const WEEKS_BACK = 12;
export const DONE_RIGHT = [62, 64, 60, 66, 65, 68, 64, 70, 72, 69, 75, 74];
export const TIME_LOST = [27, 26, 26, 25, 26, 24, 23, 22, 22, 21, 20, 19];
export const FOUNDER_WAIT = [10, 11, 10, 12, 11, 12, 13, 12, 13, 14, 13, 14];
export const DONE_PER_WEEK = [14, 16, 15, 18, 17, 19, 16, 20, 21, 19, 23, 22];

export const TARGETS = { doneRight: 85, timeLost: 10, founderWait: 4 };

export const BY_PERSON_DONE_RIGHT: [string, number][] = [
  ["Meera", 88],
  ["Priya", 84],
  ["Ravi", 79],
  ["Anil", 57],
];

/** Avg hours per task: [before pickup, between handoffs, blocked, waiting to confirm]. */
export const WAIT_SPLIT: [string, number][] = [
  ["Before pickup", 7],
  ["Between handoffs", 6],
  ["Blocked", 3],
  ["Waiting to confirm", 3],
];

/** Process: [name, waiting before pickup, worked, blocked, waiting to confirm] in hours. */
export const WAIT_BY_PROCESS: [string, number, number, number, number][] = [
  ["Payment run", 22, 10, 4, 3],
  ["Month-end close", 30, 40, 6, 5],
  ["GST filing", 8, 26, 2, 4],
  ["Ad-hoc asks", 6, 14, 3, 6],
];

/** Avg hours the founder takes to act, by approval type. */
export const FOUNDER_WAIT_BY_TYPE: [string, number][] = [
  ["Cheque signing", 8.4],
  ["Purchase approvals", 3],
  ["Credit limits", 1.6],
  ["Other", 1],
];

/** Hours before pickup, row = who passed it on, column = who picked it up. */
export const HANDOFF_PEOPLE: PersonId[] = ["vikram", "ravi", "priya", "anil", "meera"];
export const HANDOFF_GRID: (number | null)[][] = [
  [null, 5, 3, 8, 2],
  [18, null, 4, 9, 3],
  [12, 6, null, null, 4],
  [16, 11, null, null, null],
  [10, 7, 3, null, null],
];

export const ASK_DATA: [string, string[]][] = [
  [
    "Why was the payment run late this week?",
    [
      "PAY-W49 has been running 3 days 6 hours, about 2 days over plan.",
      "Anil prepared the batch in 28h (on time).",
      "It waited 17h before Ravi picked it up, then he verified it in 21h.",
      "It has waited 30h for your signature and is still open.",
    ],
  ],
  [
    "Who has the most overdue work?",
    [
      "Anil has 3 overdue tasks, the most on the team.",
      "Follow up on 3 pending vendor credit notes: 2 days late, no reply yet.",
      "Release payment to Shree Steel: blocked on a GRN.",
      "Expense claims for November: reopened once.",
    ],
  ],
  [
    "Which tasks get reopened most?",
    [
      "Expense claims and vendor reconciliations are reopened most often.",
      "Expense claims: 3 of 8 reopened in 30 days (missing bills).",
      "Vendor reconciliations: 2 of 9 reopened (amount mismatches).",
      "Everything else: under 5%.",
    ],
  ],
  [
    "How fast does Meera pick up?",
    [
      "Meera picks up in 3 hours on average, the fastest on the team.",
      "91% of her tasks finish on time.",
      "Her one late item this month: debtors ageing, waiting on Priya's reconciliation.",
    ],
  ],
];

/** Deterministic sample attendance for the last 35 days, so it looks the same on every load. */
export type AttendanceState = "present" | "late" | "leave" | "absent" | "off";
export interface AttendanceDay {
  date: Date;
  state: AttendanceState;
  daysAgo: number;
}

export function attendance(id: PersonId, now: Date) {
  const seed = id.length + id.charCodeAt(0);
  const days: AttendanceDay[] = [];
  for (let i = 34; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    date.setHours(9, 0, 0, 0);
    let state: AttendanceState = "present";
    if (date.getDay() === 0) state = "off";
    else if ((i * 7 + seed) % 23 === 0) state = "absent";
    else if ((i * 5 + seed) % 17 === 0) state = "leave";
    else if ((i * 3 + seed) % 9 === 0) state = "late";
    if (i === 0) state = "present";
    days.push({ date, state, daysAgo: i });
  }
  const work = days.filter((d) => d.state !== "off");
  const present = work.filter((d) => d.state === "present" || d.state === "late").length;
  return {
    days,
    work: work.length,
    present,
    pct: Math.round((present / work.length) * 100),
    late: work.filter((d) => d.state === "late").length,
    leave: work.filter((d) => d.state === "leave").length,
    absent: work.filter((d) => d.state === "absent").length,
  };
}

export function weekLabel(index: number, now: Date) {
  const d = new Date(now);
  d.setDate(now.getDate() - (WEEKS_BACK - 1 - index) * 7);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
