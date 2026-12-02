import { atDay, freeSlots, workDays } from "@/lib/vidhi/calendar";
import type { Booking, Chain, Dept, Person, PersonId, Task } from "@/lib/vidhi/types";

/** Everything here is fictional sample data for the demo. Dates are relative to "now" so the screens always look current. */

export const DEPT_LABEL: Record<Dept, string> = {
  Management: "Founder",
  Accounts: "Accounts team",
};

export const PEOPLE: Person[] = [
  { id: "vikram", name: "Vikram Rao", role: "Founder", dept: "Management", admin: true, mgr: null },
  { id: "ravi", name: "Ravi Kumar", role: "Accounts head", dept: "Accounts", mgr: "vikram" },
  { id: "priya", name: "Priya Sharma", role: "Accounts executive", dept: "Accounts", mgr: "ravi" },
  { id: "anil", name: "Anil Joshi", role: "Payables", dept: "Accounts", mgr: "ravi" },
  { id: "meera", name: "Meera Iyer", role: "Receivables & GST", dept: "Accounts", mgr: "ravi" },
];

export const NEED_OPTIONS = ["Discuss", "Approval", "Decision", "Stuck", "Update"] as const;
export const PROOF_OPTIONS = [
  "Payment UTR number",
  "Challan number",
  "PDF / file link",
  "Signed approval",
  "Photo / scan",
] as const;

export interface DemoState {
  tasks: Task[];
  chains: Chain[];
  bookings: Booking[];
  nextTaskId: number;
}

const HOUR = 36e5;

export function seedDemo(now: Date = new Date()): DemoState {
  const at = (d: number, h = 18, m = 0) => atDay(now, d, h, m);
  const ago = (h: number) => new Date(now.getTime() - h * HOUR);

  let seq = 1;
  const tasks: Task[] = [];

  type TaskInit = Partial<Task> & { title: string; from: PersonId; to: PersonId; due: Date };
  const add = (o: TaskInit): Task => {
    const created = o.created ?? ago(30);
    const status = o.status ?? "accepted";
    const t: Task = {
      id: seq++,
      status,
      prio: "Medium",
      created,
      acceptedAt: null,
      submittedAt: null,
      doneAt: null,
      reason: "",
      rec: "",
      proof: "",
      proofVal: "",
      reopen: 0,
      events: [],
      chain: null,
      confirmedBy: null,
      passedTo: null,
      ...o,
    };
    if (t.status !== "sent" && !t.acceptedAt) t.acceptedAt = new Date(created.getTime() + 2 * HOUR);
    tasks.push(t);
    return t;
  };

  const c1: Chain = {
    id: "PAY-W49",
    name: "Weekly vendor payment run · 12 vendors, ₹18.6 lakh",
    steps: [],
    next: [["anil", "Release payments and share UTRs"]],
  };
  const c2: Chain = {
    id: "GST-NOV",
    name: "GSTR-1 filing for November",
    steps: [],
    next: [["meera", "File GSTR-1 on the portal"]],
  };
  const c3: Chain = {
    id: "CLOSE-NOV",
    name: "November month-end close",
    steps: [],
    next: [
      ["ravi", "Close books and share P&L"],
      ["vikram", "Review P&L"],
    ],
  };
  const chains = [c1, c2, c3];
  const step = (c: Chain, o: TaskInit) => {
    const t = add({ ...o, chain: c.id });
    c.steps.push(t.id);
    return t;
  };

  step(c1, {
    title: "Prepare vendor payment batch",
    from: "vikram",
    to: "anil",
    prio: "High",
    due: at(-3, 17),
    status: "done",
    created: ago(100),
    acceptedAt: ago(98),
    submittedAt: ago(70),
    doneAt: ago(69),
  });
  step(c1, {
    title: "Verify payment batch against GRNs and invoices",
    from: "anil",
    to: "ravi",
    prio: "High",
    due: at(-2, 17),
    status: "done",
    created: ago(69),
    acceptedAt: ago(52),
    submittedAt: ago(31),
    doneAt: ago(30),
  });
  step(c1, {
    title: "Sign cheques and approve NEFT batch",
    from: "ravi",
    to: "vikram",
    prio: "High",
    due: at(0, 17),
    status: "sent",
    created: ago(30),
    proof: "Signed approval",
  });
  step(c2, {
    title: "Compile November sales invoices for GSTR-1",
    from: "ravi",
    to: "meera",
    prio: "High",
    due: at(-1, 17),
    status: "done",
    created: ago(120),
    acceptedAt: ago(118),
    submittedAt: ago(52),
    doneAt: ago(50),
  });
  step(c2, {
    title: "Review GSTR-1 data and match with books",
    from: "meera",
    to: "ravi",
    prio: "High",
    due: at(1, 17),
    status: "accepted",
    created: ago(50),
    acceptedAt: ago(22),
  });
  step(c3, {
    title: "Bank reconciliation, HDFC and Kotak (Nov)",
    from: "ravi",
    to: "priya",
    prio: "Medium",
    due: at(-3, 17),
    status: "done",
    created: ago(150),
    acceptedAt: ago(147),
    submittedAt: ago(80),
    doneAt: ago(79),
  });
  step(c3, {
    title: "Debtors ageing and provisions (Nov)",
    from: "priya",
    to: "meera",
    prio: "Medium",
    due: at(-1, 17),
    status: "sent",
    created: ago(79),
  });

  add({
    title: "Approve credit limit for a new client (₹15 lakh)",
    from: "meera",
    to: "vikram",
    prio: "Medium",
    due: at(1, 13),
    created: ago(18),
  });
  add({
    title: "Collect payment on invoice INV-882 (₹4,20,000)",
    from: "vikram",
    to: "meera",
    prio: "High",
    due: at(0, 18),
    created: ago(26),
    proof: "Payment UTR number",
  });
  add({
    title: "Release payment to Shree Steel (₹3,40,000)",
    from: "vikram",
    to: "anil",
    prio: "High",
    due: at(0, 16),
    status: "blocked",
    created: ago(30),
    acceptedAt: ago(28),
    reason: "Waiting for GRN from production to match the invoice.",
  });
  add({
    title: "Follow up on 3 pending vendor credit notes",
    from: "ravi",
    to: "anil",
    prio: "Medium",
    due: at(-2, 17),
    status: "sent",
    created: ago(96),
  });
  add({
    title: "Q3 revenue numbers for investor deck",
    from: "vikram",
    to: "ravi",
    prio: "Medium",
    due: at(2, 13),
    status: "sent",
    created: ago(1),
  });
  add({
    title: "Reply to auditor query on fixed asset register",
    from: "vikram",
    to: "ravi",
    prio: "High",
    due: at(-1, 17),
    created: ago(40),
  });
  add({
    title: "Salary sheet draft for November",
    from: "vikram",
    to: "ravi",
    prio: "High",
    due: at(1, 12),
    created: ago(20),
  });
  add({
    title: "TDS payment for November",
    from: "ravi",
    to: "priya",
    prio: "Medium",
    due: at(4, 12),
    rec: "Monthly, 7th",
    created: ago(30),
    proof: "Challan number",
  });
  add({
    title: "Petty cash count",
    from: "ravi",
    to: "priya",
    prio: "Low",
    due: at(2, 11),
    rec: "Every Friday",
    created: ago(30),
  });
  add({
    title: "Payables ageing report",
    from: "vikram",
    to: "anil",
    prio: "Medium",
    due: at(1, 12),
    created: ago(12),
  });
  add({
    title: "Expense claims for November",
    from: "ravi",
    to: "anil",
    prio: "Medium",
    due: at(0, 14),
    created: ago(60),
    acceptedAt: ago(58),
    reopen: 1,
    events: [
      { at: ago(30), tone: "r", text: "Marked done" },
      { at: ago(26), tone: "r", text: "Reopened by Ravi: two bills missing" },
    ],
  });
  add({
    title: "Send payment reminders for receivables over 60 days",
    from: "vikram",
    to: "meera",
    prio: "Medium",
    due: at(2, 12),
    status: "sent",
    created: ago(26),
  });
  add({
    title: "Kotak overdraft renewal: bank statement pack",
    from: "vikram",
    to: "priya",
    prio: "High",
    due: at(0, 12),
    status: "review",
    created: ago(48),
    acceptedAt: ago(46),
    submittedAt: ago(6),
    proof: "PDF / file link",
    proofVal: "Kotak_OD_pack.pdf",
  });
  add({
    title: "Clean up vendor master (duplicate GSTINs)",
    from: "ravi",
    to: "anil",
    prio: "Low",
    due: at(1, 17),
    status: "review",
    created: ago(70),
    acceptedAt: ago(66),
    submittedAt: ago(5),
  });
  add({
    title: "October bank reconciliation",
    from: "ravi",
    to: "priya",
    prio: "Medium",
    due: at(-5),
    status: "done",
    created: ago(160),
    acceptedAt: ago(158),
    submittedAt: ago(122),
    doneAt: ago(120),
  });
  add({
    title: "Advance tax working for Q3",
    from: "vikram",
    to: "ravi",
    prio: "High",
    due: at(-2),
    status: "done",
    created: ago(90),
    acceptedAt: ago(88),
    submittedAt: ago(62),
    doneAt: ago(60),
  });
  add({
    title: "E-way bill check for November dispatches",
    from: "ravi",
    to: "meera",
    prio: "Medium",
    due: at(-1),
    status: "done",
    created: ago(70),
    acceptedAt: ago(69),
    submittedAt: ago(40),
    doneAt: ago(38),
  });
  add({
    title: "Cash flow forecast update",
    from: "vikram",
    to: "ravi",
    prio: "Medium",
    due: at(-3),
    status: "done",
    created: ago(110),
    acceptedAt: ago(108),
    submittedAt: ago(84),
    doneAt: ago(82),
  });

  const bookings: Booking[] = [];
  const slot = freeSlots(now, "vikram", workDays(now)[0])[2];
  if (slot) {
    bookings.push({
      id: 1,
      by: "anil",
      with: "vikram",
      slot,
      task: 10,
      need: "Approval",
      detail: "Shree Steel wants 50% advance before sending the revised invoice. OK to release ₹1.7 lakh?",
    });
  }

  return { tasks, chains, bookings, nextTaskId: seq };
}
