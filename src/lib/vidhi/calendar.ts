import type { PersonId } from "./types";

/** [start hour, start minute, minutes long, label]. Sample busy blocks on each person's Google Calendar. */
type BusyBlock = [number, number, number, string];

const BUSY: Record<string, BusyBlock[]> = {
  vikram: [
    [10, 0, 90, "Shop floor round"],
    [12, 0, 60, "Client call"],
    [14, 30, 60, "Design review"],
    [16, 30, 30, "Cheque signing"],
  ],
  _: [
    [11, 0, 60, "Team meeting"],
    [15, 0, 45, "Busy"],
  ],
};

export const SLOT_MINUTES = [0, 15, 30, 45] as const;
export const SLOT_HOURS = [10, 11, 12, 13, 14, 15, 16, 17] as const;

/** Day offset d is counted from today. Odd days shift other people's blocks by 30 minutes, like the demo. */
export function busyAt(id: PersonId, d: number, h: number, m: number): BusyBlock | undefined {
  const list = BUSY[id] ?? BUSY._;
  const s = h * 60 + m;
  const shift = d % 2 ? 30 : 0;
  return list.find(([bh, bm, dur]) => {
    const st = bh * 60 + bm + (id === "vikram" ? 0 : shift);
    return s >= st && s < st + dur;
  });
}

export function atDay(now: Date, d: number, h = 18, m = 0): Date {
  const x = new Date(now);
  x.setDate(x.getDate() + d);
  x.setHours(h, m, 0, 0);
  return x;
}

/** The next four working days (Sunday is off). After 5 pm, today is skipped. */
export function workDays(now: Date): number[] {
  const out: number[] = [];
  for (let d = now.getHours() >= 17 ? 1 : 0; out.length < 4; d++) {
    if (atDay(now, d).getDay() !== 0) out.push(d);
  }
  return out;
}

export function freeSlots(now: Date, id: PersonId, d: number): Date[] {
  const out: Date[] = [];
  for (const h of SLOT_HOURS) {
    for (const m of SLOT_MINUTES) {
      const s = atDay(now, d, h, m);
      if (!busyAt(id, d, h, m) && s > now) out.push(s);
    }
  }
  return out;
}
