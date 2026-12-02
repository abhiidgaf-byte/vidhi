import { dur, HOUR } from "./format";
import { firstName, getFounder, getPerson } from "./people";
import { isLate } from "./tasks";
import type { AppEvent, Chain, EventTone, Task } from "./types";

export interface TimelineItem {
  at: Date;
  tone: EventTone;
  text: string;
}

export function buildTimeline(t: Task, chains: Chain[], log: AppEvent[], now: Date): TimelineItem[] {
  const from = getPerson(t.from);
  const mine = log.filter((x) => x.taskId === t.id);
  const e: TimelineItem[] = [{ at: t.created, tone: "b", text: `Asked by ${from.name}` }];
  if (t.chain) {
    const c = chains.find((x) => x.id === t.chain);
    const i = c ? c.steps.indexOf(t.id) : -1;
    if (c && i > 0) e[0].text = `Handed over by ${from.name} (step ${i + 1} of ${c.id})`;
  }
  if (mine.some((x) => x.type === "reassigned")) e.shift();
  const age = now.getTime() - t.created.getTime();
  const pickup = t.acceptedAt ? t.acceptedAt.getTime() - t.created.getTime() : 0;
  if (t.status === "sent" || (t.acceptedAt && pickup > 24 * HOUR)) {
    if (age > 24 * HOUR) {
      e.push({ at: new Date(t.created.getTime() + 24 * HOUR), tone: "a", text: `Vidhi reminded ${firstName(t.to)}` });
    }
    const founder = getFounder();
    if (age > 48 * HOUR && t.to !== founder.id && (!t.acceptedAt || pickup > 48 * HOUR)) {
      e.push({
        at: new Date(t.created.getTime() + 48 * HOUR),
        tone: "r",
        text: `No reply in 48h. Vidhi told ${founder.name}`,
      });
    }
  }
  if (t.acceptedAt) {
    e.push({ at: t.acceptedAt, tone: "b", text: `${firstName(t.to)} accepted · picked up after ${dur(pickup)}` });
  }
  e.push(...t.events);
  const loggedBlock = mine.some((x) => x.type === "blocked");
  if (t.status === "blocked" && t.acceptedAt && !loggedBlock) {
    e.push({ at: new Date(t.acceptedAt.getTime() + HOUR), tone: "a", text: `Blocked: ${t.reason}` });
  }
  for (const x of mine) {
    if (x.type === "blocked") e.push({ at: x.at, tone: "a", text: `Blocked: ${x.detail}` });
    else if (x.type === "unblocked") e.push({ at: x.at, tone: "b", text: `${firstName(x.actor)} is unblocked` });
    else if (x.type === "passed_on") e.push({ at: x.at, tone: "b", text: x.detail });
    else if (x.type === "reassigned") e.push({ at: x.at, tone: "a", text: x.detail });
    else if (x.type === "nudged")
      e.push({ at: x.at, tone: "a", text: `${firstName(x.actor)} nudged ${firstName(t.to)}` });
  }
  if (t.submittedAt) {
    e.push({ at: t.submittedAt, tone: "b", text: `Marked done${t.proofVal ? ` with proof: ${t.proofVal}` : ""}` });
  }
  if (t.doneAt && !mine.some((x) => x.type === "passed_on")) {
    const by =
      t.confirmedBy && t.confirmedBy !== t.from ? `${getPerson(t.confirmedBy).name}, for ${from.name}` : from.name;
    e.push({ at: t.doneAt, tone: "g", text: `Confirmed by ${by}` });
  }
  if (isLate(t, now)) e.push({ at: now, tone: "r", text: `Overdue by ${dur(now.getTime() - t.due.getTime())}` });
  return e.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export interface ChainStep {
  task: Task;
  wait: number;
  work: number;
  worst: boolean;
}

/** Time each step waited before pickup and time it was worked on. The longest wait after step 1 is flagged. */
export function chainSteps(c: Chain, tasks: Task[], now: Date) {
  const steps = c.steps.map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t);
  let worstIdx = -1;
  let worstVal = 0;
  const rows: ChainStep[] = steps.map((task, i) => {
    const wait = (task.acceptedAt ?? now).getTime() - task.created.getTime();
    const work = task.acceptedAt ? (task.submittedAt ?? now).getTime() - task.acceptedAt.getTime() : 0;
    if (i > 0 && wait > worstVal) {
      worstVal = wait;
      worstIdx = i;
    }
    return { task, wait, work, worst: false };
  });
  if (worstIdx >= 0 && worstVal > 24 * HOUR) rows[worstIdx].worst = true;
  const last = steps.at(-1);
  const total = last && steps[0] ? (last.doneAt ?? now).getTime() - steps[0].created.getTime() : 0;
  return { rows, total };
}
