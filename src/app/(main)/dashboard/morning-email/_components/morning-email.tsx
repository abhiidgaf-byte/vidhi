"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { fmtDay, fmtLongDay, fmtTime, when } from "@/lib/vidhi/format";
import { firstName, getPerson } from "@/lib/vidhi/people";
import { GROUP_ORDER, groupTasks, tone } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { DuePill, PriorityBadge } from "../../_components/vidhi/badges";
import { PageBody, PageHeader } from "../../_components/vidhi/page-header";

const GROUP_DOT: Record<(typeof GROUP_ORDER)[number], string> = {
  Overdue: "bg-red-600",
  Today: "bg-orange-600",
  "Tomorrow or the day after": "bg-blue-600",
  "Next week": "bg-slate-400",
};

const isToday = (d: Date, now: Date) => d.toDateString() === now.toDateString();

export function MorningEmail() {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const bookings = useVidhiStore((s) => s.bookings);

  const g = groupTasks(
    tasks.filter((t) => t.to === me),
    now,
  );
  const waiting = tasks.filter((t) => t.from === me && t.status === "review");
  const today = bookings.filter((b) => (b.with === me || b.by === me) && isToday(b.slot, now));
  const me_ = getPerson(me);

  return (
    <PageBody>
      <PageHeader
        title="Morning email"
        subtitle={`What ${me === "vikram" ? "you get" : `${firstName(me)} gets`} at 9:30 am every working day`}
      />

      <div className="max-w-175 overflow-hidden rounded-[18px] border bg-card shadow-xs">
        <div className="grid grid-cols-[70px_1fr] gap-1 border-b p-4 text-[13px]">
          <span className="text-muted-foreground">From</span>
          <b className="font-medium">Vidhi &lt;vidhi@company.in&gt;</b>
          <span className="text-muted-foreground">To</span>
          <b className="font-medium">{me_.name}</b>
          <span className="text-muted-foreground">Subject</span>
          <b className="font-medium">
            Your day, {fmtDay(now)} · {g.Today.length} due today
            {g.Overdue.length ? `, ${g.Overdue.length} overdue` : ""}
          </b>
        </div>

        <div className="p-4">
          <p className="text-muted-foreground text-xs">{fmtLongDay(now)}</p>
          <p className="mt-1">Good morning {firstName(me)}, here's your day, highest priority first.</p>

          {GROUP_ORDER.filter((k) => g[k].length > 0).map((k) => (
            <div key={k} className="mt-4.5">
              <div className="mb-2 flex items-center gap-2 font-semibold text-[13px]">
                <span className={`size-2 rounded-full ${GROUP_DOT[k]}`} />
                {k} ({g[k].length})
              </div>
              <div className="rounded-lg border">
                {g[k].map((t, i) => (
                  <div key={t.id} className={`flex justify-between gap-3 px-3 py-2.5 ${i ? "border-t" : ""}`}>
                    <span>
                      <span className="mr-2 inline-block align-middle">
                        <PriorityBadge priority={t.prio} />
                      </span>
                      <span className="font-medium">{t.title}</span>
                      <span className="block text-muted-foreground text-xs">from {firstName(t.from)}</span>
                    </span>
                    <span className="self-start">
                      <DuePill tone={tone(t, now)}>{when(t.due, now)}</DuePill>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {waiting.length > 0 && (
            <div className="mt-4.5">
              <div className="font-semibold text-[13px]">Please confirm ({waiting.length})</div>
              <div className="mt-1 text-muted-foreground text-xs">
                {waiting.map((t) => (
                  <div key={t.id}>
                    {firstName(t.to)}: {t.title}
                  </div>
                ))}
              </div>
            </div>
          )}

          {today.length > 0 && (
            <div className="mt-4.5">
              <div className="font-semibold text-[13px]">Meetings booked today</div>
              <div className="mt-1 text-muted-foreground text-xs">
                {today.map((x) => (
                  <div key={x.id}>
                    {fmtTime(x.slot)} · {getPerson(x.with === me ? x.by : x.with).name} · {x.need}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5">
            <Button asChild>
              <Link href="/dashboard/tasks">Open Vidhi</Link>
            </Button>
          </div>
        </div>
      </div>
    </PageBody>
  );
}
