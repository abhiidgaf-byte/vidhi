const MIN = 6e4;
const HOUR = 36e5;
const DAY = 864e5;

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** Whole days from today to d (negative = in the past). */
export const dayDiff = (d: Date, now: Date) => Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY);

export const fmtTime = (d: Date) =>
  d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();

export const fmtDay = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export const fmtLongDay = (d: Date) =>
  d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

export function when(d: Date, now: Date) {
  const k = dayDiff(d, now);
  const day = k === 0 ? "Today" : k === 1 ? "Tomorrow" : k === -1 ? "Yesterday" : fmtDay(d);
  return `${day}, ${fmtTime(d)}`;
}

/** Short duration: 45m, 6h, 2d 4h. */
export function dur(ms: number) {
  const m = Math.round(Math.max(0, ms) / MIN);
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  const r = h % 24;
  return `${d}d${r ? ` ${r}h` : ""}`;
}

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Nearest half-hour as HH:MM, used by the "By when" time list. */
export const halfHour = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${d.getMinutes() >= 30 ? "30" : "00"}`;

export const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 9; h <= 20; h++) for (const m of ["00", "30"]) out.push(`${String(h).padStart(2, "0")}:${m}`);
  return out;
})();

export { DAY, HOUR, MIN };
