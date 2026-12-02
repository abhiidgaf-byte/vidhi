"use client";

import { type FormEvent, useState } from "react";

import { cn } from "cn";
import { toast } from "sonner";

import { NEED_OPTIONS, PEOPLE } from "@/data/vidhi-demo";
import { atDay, busyAt, SLOT_HOURS, SLOT_MINUTES, workDays } from "@/lib/vidhi/calendar";
import { dayDiff, fmtDay, fmtTime, when } from "@/lib/vidhi/format";
import { firstName } from "@/lib/vidhi/people";
import { isOpen } from "@/lib/vidhi/tasks";
import type { PersonId } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { Band, PageFooter, PageHero } from "../../_components/vidhi/bands";
import { PageHeader } from "../../_components/vidhi/page-header";

export function BookTime() {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const bookings = useVidhiStore((s) => s.bookings);
  const book = useVidhiStore((s) => s.book);

  const others = PEOPLE.filter((p) => p.id !== me);
  const [withId, setWithId] = useState<PersonId>(others[0].id);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<number | null>(null);
  const [taskId, setTaskId] = useState("");
  const [need, setNeed] = useState<(typeof NEED_OPTIONS)[number]>("Discuss");
  const [detail, setDetail] = useState("");

  const w = withId === me ? others[0].id : withId;
  const days = workDays(now);
  const d = days[dayIdx] ?? days[0];
  const taken = new Set(bookings.filter((b) => b.with === w).map((b) => b.slot.getTime()));
  const myOpen = tasks.filter((t) => (t.to === me || t.from === me) && isOpen(t));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!slot) return void toast("Pick a free slot first.");
    if (!detail.trim()) return void toast("Add one line about what it's for.");
    book({ with: w, slot: new Date(slot), task: taskId ? Number(taskId) : null, need, detail });
    setSlot(null);
    setDetail("");
  };

  const field = "min-h-10 w-full rounded-lg border border-[#d2d2d7] bg-white px-2.5 text-[13px]";
  const lab = "font-semibold text-[#333333] text-xs";
  return (
    <>
      <PageHeader title="Book time" subtitle="" />
      <PageHero
        title="15 minutes, when they're free."
        intro="Pick a free slot on someone's Google Calendar and say why. It goes straight onto both calendars with a Meet link."
      />
      <Band bg="parchment" className="pt-8 pb-14">
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[3_1_560px] flex-col gap-4 rounded-[18px] border bg-white px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-[21px]">{firstName(w)}&apos;s calendar</h2>
              <div className="flex items-center gap-2">
                <label htmlFor="book-who" className="text-[#6e6e73] text-xs">
                  Person
                </label>
                <select
                  id="book-who"
                  className="min-h-9 rounded-lg border border-[#d2d2d7] bg-white px-2.5 text-[13px]"
                  value={w}
                  onChange={(e) => {
                    setWithId(e.target.value as PersonId);
                    setSlot(null);
                  }}
                >
                  {others.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              role="group"
              aria-label="Day"
              className="inline-flex flex-wrap gap-0.5 self-start rounded-full bg-[#f0f0f0] p-[3px]"
            >
              {days.map((x, i) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={i === dayIdx}
                  className={cn(
                    "min-h-[34px] rounded-full px-3.5 text-[13px]",
                    i === dayIdx ? "bg-white font-semibold ring-1 ring-[#e0e0e0]" : "text-[#333333]",
                  )}
                  onClick={() => {
                    setDayIdx(i);
                    setSlot(null);
                  }}
                >
                  {dayDiff(atDay(now, x), now) === 0 ? "Today" : fmtDay(atDay(now, x))}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-[72px_repeat(4,minmax(0,1fr))] items-center gap-1.5">
              {SLOT_HOURS.map((h) => (
                <SlotRow
                  key={h}
                  hour={h}
                  render={(m) => {
                    const s = atDay(now, d, h, m);
                    const busy = busyAt(w, d, h, m);
                    const past = s <= now;
                    const isTaken = taken.has(s.getTime());
                    const selected = slot === s.getTime();
                    const disabled = !!busy || past || isTaken;
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={disabled}
                        aria-pressed={selected}
                        title={busy ? busy[3] : isTaken ? "Booked" : past ? "Past" : "Free"}
                        onClick={() => setSlot(s.getTime())}
                        className={cn(
                          "min-h-9 rounded-lg border border-[#d2d2d7] bg-white text-xs hover:border-[#0066cc]",
                          selected && "border-[#0066cc] bg-[#0066cc] font-semibold text-white hover:text-white",
                          disabled && "cursor-not-allowed border-0 bg-[#f5f5f7] text-[#6e6e73] hover:border-0",
                          busy && "bg-[repeating-linear-gradient(-45deg,#f5f5f7,#f5f5f7_3px,#e8e8ed_3px,#e8e8ed_6px)]",
                        )}
                      >
                        {busy ? "Busy" : isTaken ? "Booked" : `:${String(m).padStart(2, "0")}`}
                      </button>
                    );
                  }}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-[18px] text-[#333333] text-xs">
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-[repeating-linear-gradient(-45deg,#f5f5f7,#f5f5f7_3px,#e0e0e0_3px,#e0e0e0_6px)]" />
                Busy on Google Calendar
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded border border-[#d2d2d7]" />
                Free, 15 min
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-[#0066cc]" />
                Your pick
              </span>
            </div>
          </div>

          <form
            onSubmit={submit}
            className="flex min-w-0 flex-[2_1_340px] flex-col gap-4 rounded-[18px] border bg-white px-6 py-5"
          >
            <h2 className="font-semibold text-[21px]">What&apos;s it about?</h2>
            <div className="flex flex-col gap-1">
              <span className={lab}>Slot</span>
              <span className={cn("font-semibold text-sm", !slot && "text-[#6e6e73]")}>
                {slot ? `${when(new Date(slot), now)} · 15 min with ${firstName(w)}` : "Pick a free slot"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="book-task" className={lab}>
                Linked task <span className="font-normal text-[#6e6e73]">(optional)</span>
              </label>
              <select id="book-task" className={field} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                <option value="">Not about a task</option>
                {myOpen.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className={lab}>Need</span>
              <div role="group" aria-label="Need" className="flex flex-wrap gap-1.5">
                {NEED_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={need === n}
                    className={cn(
                      "min-h-[34px] rounded-full border px-3.5 text-[13px]",
                      need === n
                        ? "border-[#0066cc] bg-[#eef5fd] font-semibold text-[#0066cc]"
                        : "border-[#d2d2d7] bg-white",
                    )}
                    onClick={() => setNeed(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="book-detail" className={lab}>
                In one line <span className="font-normal text-[#6e6e73]">(required)</span>
              </label>
              <textarea
                id="book-detail"
                rows={3}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="e.g. Need approval on advance to Shree Steel"
                className="w-full resize-y rounded-lg border border-[#d2d2d7] px-3 py-2.5 text-[13px] leading-[1.45]"
              />
            </div>
            <span className="text-[#6e6e73] text-xs leading-[1.4]">
              Only free slots can be booked. A reason is needed so nobody gets a meeting with no context.
            </span>
            <button
              type="submit"
              disabled={!slot || !detail.trim()}
              className="min-h-10 rounded-full bg-[#0066cc] px-5 text-sm text-white disabled:bg-[#b3b3b8]"
            >
              Block 15 minutes
            </button>
          </form>
        </div>
      </Band>
      <PageFooter>
        Demo data. Busy times are a sample of what a real Google Calendar would return. Names and amounts are fictional.
      </PageFooter>
    </>
  );
}

function SlotRow({ hour, render }: Readonly<{ hour: number; render: (m: number) => React.ReactNode }>) {
  const label = fmtTime(new Date(2000, 0, 1, hour, 0));
  return (
    <>
      <span className="text-muted-foreground text-xs">{label}</span>
      {SLOT_MINUTES.map((m) => render(m))}
    </>
  );
}
