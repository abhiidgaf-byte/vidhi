import { PEOPLE } from "@/data/vidhi-demo";

import type { Person, PersonId, Priority } from "./types";

export interface ParsedAsk {
  to: Person | undefined;
  /** Days from today. */
  dayOffset: number;
  hour: number;
  minute: number;
  prio: Priority;
  title: string;
}

/** "Type it the way you'd say it": a simple rule-based reader, not a model. */
export function parseAsk(text: string, me: PersonId, now: Date): ParsedAsk {
  const low = text.toLowerCase();
  const to = PEOPLE.find((p) => p.id !== me && new RegExp(`\\b${p.name.split(" ")[0].toLowerCase()}\\b`).test(low));

  let hour = 17;
  let minute = 0;
  const t = low.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (t) {
    hour = (Number(t[1]) % 12) + (t[3] === "pm" ? 12 : 0);
    minute = Number(t[2] ?? 0);
  } else if (/\bnoon\b/.test(low)) hour = 12;

  const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  let dayOffset: number | null = null;
  if (/\b(today|eod|tonight)\b/.test(low)) dayOffset = 0;
  else if (/\btomorrow\b/.test(low)) dayOffset = 1;
  else {
    const i = days.findIndex((x) => low.includes(x));
    if (i >= 0) dayOffset = (i - now.getDay() + 7) % 7 || 7;
  }

  const prio: Priority = /\b(urgent|asap|high|important)\b/.test(low)
    ? "High"
    : /\b(low|whenever|no rush)\b/.test(low)
      ? "Low"
      : "Medium";

  const title = text
    .replace(/^\s*(please\s+)?(ask|tell|remind|get)\s+\w+\s+(to\s+|for\s+|about\s+)?/i, "")
    .replace(/[,\s]+(urgent|asap|high priority|no rush)\b.*$/i, "")
    .replace(/\s+(by|before|on|till|until)\s+.*$/i, "")
    .replace(/\s+(today|tomorrow|eod)\s*$/i, "")
    .trim();

  return { to, dayOffset: dayOffset ?? 1, hour, minute, prio, title: title.charAt(0).toUpperCase() + title.slice(1) };
}
