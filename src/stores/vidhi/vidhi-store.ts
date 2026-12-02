import { toast } from "sonner";
import { create } from "zustand";

import { seedDemo } from "@/data/vidhi-demo";
import { when } from "@/lib/vidhi/format";
import { firstName, getPerson } from "@/lib/vidhi/people";
import type { AppEvent, AppEventType, Booking, Chain, PersonId, Priority, Task } from "@/lib/vidhi/types";

export type VidhiDialog =
  | { kind: "ask"; to?: PersonId; prev?: number }
  | { kind: "block"; id: number }
  | { kind: "done"; id: number }
  | { kind: "reopen"; id: number }
  | { kind: "reassign"; id: number };

export interface NewAskInput {
  title: string;
  to: PersonId;
  prio: Priority;
  due: Date;
  proof: string;
}

export interface BookInput {
  with: PersonId;
  slot: Date;
  task: number | null;
  need: string;
  detail: string;
}

interface VidhiState {
  now: Date;
  tasks: Task[];
  chains: Chain[];
  bookings: Booking[];
  /** One row per action: who did what to which task, and when. */
  events: AppEvent[];
  nextTaskId: number;
  me: PersonId;
  openTaskId: number | null;
  dialog: VidhiDialog | null;

  setMe: (id: PersonId) => void;
  openTask: (id: number) => void;
  closeTask: () => void;
  openDialog: (d: VidhiDialog) => void;
  closeDialog: () => void;
  tick: () => void;

  gotIt: (id: number) => void;
  unblock: (id: number) => void;
  block: (id: number, reason: string) => void;
  markDone: (id: number, proofVal: string) => void;
  confirm: (id: number) => void;
  reopen: (id: number, reason: string) => void;
  nudge: (id: number) => void;
  newAsk: (input: NewAskInput) => void;
  passOn: (prevId: number, input: NewAskInput) => void;
  reassign: (id: number, to: PersonId) => void;
  book: (input: BookInput) => void;
  reset: () => void;
}

const initial = () => {
  const now = new Date();
  return { now, ...seedDemo(now), events: [] as AppEvent[] };
};

export const useVidhiStore = create<VidhiState>()((set, get) => {
  const find = (id: number) => get().tasks.find((t) => t.id === id);

  /** Append one event to the log. Returns the new list so it can be set together with the task change. */
  const withEvent = (type: AppEventType, taskId: number, detail: string, at: Date): AppEvent[] => {
    const list = get().events;
    return [...list, { id: list.length + 1, taskId, actor: get().me, type, at, detail }];
  };

  const patch = (
    id: number,
    type: AppEventType,
    detail: string,
    fn: (t: Task, now: Date) => Partial<Task>,
    extra?: Partial<VidhiState>,
  ) => {
    const now = new Date();
    set((s) => ({
      now,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...fn(t, now) } : t)),
      events: withEvent(type, id, detail, now),
      ...extra,
    }));
  };

  const makeTask = (id: number, input: NewAskInput, now: Date): Task => ({
    id,
    title: input.title,
    from: get().me,
    to: input.to,
    prio: input.prio,
    due: input.due,
    status: "sent",
    created: now,
    acceptedAt: null,
    submittedAt: null,
    doneAt: null,
    reason: "",
    rec: "",
    proof: input.proof,
    proofVal: "",
    reopen: 0,
    events: [],
    chain: null,
    confirmedBy: null,
    passedTo: null,
  });

  return {
    ...initial(),
    me: "vikram",
    openTaskId: null,
    dialog: null,

    setMe: (id) => set({ me: id, openTaskId: null, dialog: null, now: new Date() }),
    openTask: (id) => set({ openTaskId: id }),
    closeTask: () => set({ openTaskId: null }),
    openDialog: (dialog) => set({ dialog }),
    closeDialog: () => set({ dialog: null }),
    tick: () => set({ now: new Date() }),

    gotIt: (id) => {
      const t = find(id);
      if (!t) return;
      patch(id, "got_it", "", (x, now) => ({ status: "accepted", acceptedAt: x.acceptedAt ?? now, reason: "" }));
      toast(`${firstName(t.from)} can see you're on it.`);
    },

    unblock: (id) => {
      const t = find(id);
      if (!t) return;
      patch(id, "unblocked", "", () => ({ status: "accepted", reason: "" }));
      toast(`${firstName(t.from)} can see you're back on it.`);
    },

    block: (id, reason) => {
      const t = find(id);
      if (!t) return;
      patch(id, "blocked", reason.trim(), () => ({ status: "blocked", reason: reason.trim() }), { dialog: null });
      toast(`${firstName(t.from)} has been told you're blocked.`);
    },

    markDone: (id, proofVal) => {
      const t = find(id);
      if (!t) return;
      patch(
        id,
        "marked_done",
        proofVal.trim(),
        (_x, now) => ({ status: "review", submittedAt: now, proofVal: proofVal.trim() }),
        { dialog: null },
      );
      toast(`Sent to ${firstName(t.from)} to confirm.`);
    },

    confirm: (id) => {
      const t = find(id);
      if (!t) return;
      const me = get().me;
      patch(id, "confirmed", me === t.from ? "" : `for ${getPerson(t.from).name}`, (_x, now) => ({
        status: "done",
        doneAt: now,
        confirmedBy: me === t.from ? null : me,
      }));
      toast(`Confirmed. Counted as done for ${firstName(t.to)}.`);
    },

    reopen: (id, reason) => {
      const t = find(id);
      if (!t) return;
      const me = get().me;
      patch(
        id,
        "reopened",
        reason.trim(),
        (x, now) => ({
          status: "accepted",
          reopen: x.reopen + 1,
          events: [
            ...x.events,
            ...(x.passedTo === null ? [{ at: x.submittedAt ?? now, tone: "r" as const, text: "Marked done" }] : []),
            { at: now, tone: "r" as const, text: `Reopened by ${getPerson(me).name}: ${reason.trim()}` },
          ],
          submittedAt: null,
          doneAt: null,
          confirmedBy: null,
          proofVal: "",
        }),
        { dialog: null },
      );
      toast(`Sent back to ${firstName(t.to)}.`);
    },

    nudge: (id) => {
      const t = find(id);
      if (!t) return;
      patch(id, "nudged", "", () => ({}));
      toast(`Vidhi nudged ${firstName(t.to)}.`);
    },

    newAsk: (input) => {
      const now = new Date();
      const id = get().nextTaskId;
      set((s) => ({
        now,
        tasks: [...s.tasks, makeTask(id, input, now)],
        nextTaskId: id + 1,
        events: withEvent("asked", id, input.title, now),
        dialog: null,
      }));
      toast(`Sent to ${firstName(input.to)}. Vidhi reminds them after 24 hours of silence.`);
    },

    passOn: (prevId, input) => {
      const prev = find(prevId);
      if (!prev) return;
      const now = new Date();
      const id = get().nextTaskId;
      const detail = `${firstName(get().me)} passed this to ${firstName(input.to)}`;
      set((s) => {
        let chains = s.chains;
        let chainId = prev.chain;
        if (!chainId) {
          chainId = `H-${prev.id}`;
          chains = [...chains, { id: chainId, name: `Handoff · ${prev.title}`, steps: [prev.id], next: [] }];
        }
        const cid = chainId;
        chains = chains.map((c) => (c.id === cid ? { ...c, steps: [...c.steps, id] } : c));
        const next = { ...makeTask(id, input, now), chain: cid };
        const tasks = s.tasks.map((t) =>
          t.id === prevId
            ? { ...t, status: "done" as const, submittedAt: now, doneAt: now, chain: cid, passedTo: id }
            : t,
        );
        return {
          now,
          chains,
          tasks: [...tasks, next],
          nextTaskId: id + 1,
          events: [
            ...withEvent("passed_on", prevId, detail, now),
            { id: s.events.length + 2, taskId: id, actor: s.me, type: "asked" as const, at: now, detail: input.title },
          ],
          dialog: null,
        };
      });
      toast(`Passed to ${firstName(input.to)}. ${firstName(prev.from)} is told and the clock starts now.`);
    },

    reassign: (id, to) => {
      const t = find(id);
      if (!t || t.to === to) return;
      const me = get().me;
      const detail = `Reassigned by ${firstName(me)} from ${firstName(t.to)} to ${firstName(to)}`;
      patch(
        id,
        "reassigned",
        detail,
        (x, now) => ({
          to,
          status: "sent",
          created: now,
          acceptedAt: null,
          submittedAt: null,
          reason: "",
          events: [
            ...x.events,
            {
              at: x.created,
              tone: "b" as const,
              text: `Asked by ${getPerson(x.from).name} (originally for ${firstName(x.to)})`,
            },
          ],
        }),
        { dialog: null },
      );
      toast(`Reassigned to ${firstName(to)}. Their clock starts now.`);
    },

    book: (input) => {
      const now = new Date();
      set((s) => ({
        now,
        bookings: [
          ...s.bookings,
          {
            id: s.bookings.length + 1,
            by: s.me,
            with: input.with,
            slot: input.slot,
            task: input.task,
            need: input.need,
            detail: input.detail.trim(),
          },
        ],
      }));
      toast(`Blocked ${when(input.slot, now)} on ${firstName(input.with)}'s calendar.`);
    },

    reset: () => {
      set({ ...initial(), openTaskId: null, dialog: null });
      toast("Demo data reset.");
    },
  };
});
