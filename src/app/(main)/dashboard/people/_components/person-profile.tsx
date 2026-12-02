"use client";

import Link from "next/link";

import { cn } from "cn";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { attendance, PERF, REOPEN, WEEK_LABELS, WEEKS } from "@/data/vidhi-analytics";
import { DEPT_LABEL, PEOPLE } from "@/data/vidhi-demo";
import { fmtDay, when } from "@/lib/vidhi/format";
import { firstName, getPerson } from "@/lib/vidhi/people";
import { byPriorityThenDue, isOpen } from "@/lib/vidhi/tasks";
import type { PersonId } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard, Legend } from "../../_components/vidhi/admin-bits";
import { PersonAvatar } from "../../_components/vidhi/badges";
import { EmptyNote, KpiCard, KpiRow, Panel } from "../../_components/vidhi/kpi-card";
import { PageBody } from "../../_components/vidhi/page-header";
import { TaskTable } from "../../_components/vidhi/task-table";

const ATT_STYLE = {
  present: "bg-green-100 text-green-800",
  late: "bg-amber-100 text-amber-800",
  leave: "bg-blue-100 text-blue-800",
  absent: "bg-red-100 text-red-700",
  off: "bg-transparent text-muted-foreground/50",
} as const;

export function PersonProfile({ id }: Readonly<{ id: string }>) {
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const openDialog = useVidhiStore((s) => s.openDialog);
  const openTask = useVidhiStore((s) => s.openTask);

  const person = PEOPLE.find((p) => p.id === id);
  if (!person) {
    return (
      <AdminGuard>
        <PageBody>
          <EmptyNote>
            No one with that name.{" "}
            <Link href="/dashboard/people" className="text-primary underline">
              Back to people
            </Link>
          </EmptyNote>
        </PageBody>
      </AdminGuard>
    );
  }

  const pid = person.id as PersonId;
  const perf = PERF[pid];
  const att = attendance(pid, now);
  const mine = tasks.filter((t) => t.to === pid);
  const open = mine.filter(isOpen).sort(byPriorityThenDue);
  const done = mine.filter((t) => t.status === "done");
  const weeks = WEEKS[pid] ?? WEEKS._;
  const pad = (att.days[0].date.getDay() + 6) % 7;

  return (
    <AdminGuard>
      <PageBody>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/people">
              <ArrowLeft data-icon="inline-start" />
              All people
            </Link>
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/dashboard/book">Book time</Link>
            </Button>
            <Button onClick={() => openDialog({ kind: "ask", to: pid })}>Ask {firstName(pid)}</Button>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-[18px] border bg-card p-4 shadow-xs">
          <PersonAvatar id={pid} className="size-12 text-base" />
          <div>
            <h1 className="font-semibold text-lg leading-tight">{person.name}</h1>
            <p className="text-muted-foreground text-[13px]">
              {person.role} · {DEPT_LABEL[person.dept]}
              {person.mgr ? ` · reports to ${getPerson(person.mgr).name}` : ""}
            </p>
          </div>
        </div>

        <KpiRow>
          <KpiCard
            label="On-time rate"
            value={`${perf.onTime}%`}
            hint="done by deadline, 30 days"
            tone={perf.onTime >= 85 ? "green" : perf.onTime >= 70 ? "orange" : "red"}
          />
          <KpiCard label="Avg time to pick up" value={perf.pickup} hint="from ask to “got it”" />
          <KpiCard
            label="Reopen rate"
            value={`${REOPEN[pid]}%`}
            hint="marked done but wasn't"
            tone={REOPEN[pid] >= 10 ? "red" : undefined}
          />
          <KpiCard
            label="Attendance"
            value={`${att.pct}%`}
            hint={`${att.present} of ${att.work} working days`}
            tone={att.pct >= 90 ? "green" : "orange"}
          />
        </KpiRow>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Tasks by week">
            <div className="flex flex-col gap-1 p-4">
              {weeks.map(([onTime, late], i) => (
                <div
                  key={WEEK_LABELS[i]}
                  className="grid grid-cols-[80px_minmax(0,1fr)_96px] items-center gap-3 py-1 text-xs"
                >
                  <span className="text-muted-foreground">{WEEK_LABELS[i]}</span>
                  <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                    <i className="block bg-green-700" style={{ width: `${(onTime / 8) * 100}%` }} />
                    <i className="block bg-red-600" style={{ width: `${(late / 8) * 100}%` }} />
                  </div>
                  <span className="text-right font-semibold">
                    {onTime}/{onTime + late} on time
                  </span>
                </div>
              ))}
              <div className="mt-2">
                <Legend
                  items={[
                    ["bg-green-700", "On time"],
                    ["bg-red-600", "Late"],
                  ]}
                />
              </div>
            </div>
          </Panel>

          <Panel title="Attendance" note="Last 5 weeks">
            <div className="p-4">
              <div className="grid max-w-sm grid-cols-7 gap-1 text-center text-xs">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <div key={`${d}${i + 1}`} className="font-semibold text-muted-foreground">
                    {d}
                  </div>
                ))}
                {Array.from({ length: pad }, (_, i) => (
                  <div key={`pad-${i + 1}`} />
                ))}
                {att.days.map((d) => (
                  <div
                    key={d.daysAgo}
                    title={`${fmtDay(d.date)}: ${d.state}`}
                    className={cn(
                      "grid aspect-square place-items-center rounded-md",
                      ATT_STYLE[d.state],
                      d.daysAgo === 0 && "ring-2 ring-primary",
                    )}
                  >
                    {d.date.getDate()}
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <Legend
                  items={[
                    ["bg-green-100", "Present"],
                    ["bg-amber-100", `Late in ${att.late}`],
                    ["bg-blue-100", `Leave ${att.leave}`],
                    ["bg-red-100", `Absent ${att.absent}`],
                  ]}
                />
              </div>
            </div>
          </Panel>
        </div>

        <Panel title="Open tasks" count={open.length}>
          {open.length ? <TaskTable tasks={open} mode="team" first="Task" /> : <EmptyNote>No open tasks.</EmptyNote>}
        </Panel>

        <Panel title="Completed" count={done.length}>
          {done.length ? (
            <ul className="divide-y">
              {done.map((t) => {
                const onTime = !!t.submittedAt && t.submittedAt <= t.due;
                return (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openTask(t.id)}
                        className="text-left font-medium hover:text-primary hover:underline"
                      >
                        {t.title}
                      </button>
                      <div className="text-muted-foreground text-xs">
                        Confirmed by {getPerson(t.confirmedBy ?? t.from).name}
                        {t.doneAt ? ` · ${when(t.doneAt, now)}` : ""}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-semibold text-xs",
                        onTime ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600",
                      )}
                    >
                      {onTime ? "On time" : "Late"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyNote>Nothing completed yet.</EmptyNote>
          )}
        </Panel>
        <p className="text-muted-foreground text-xs">
          Sample figures. In the real app, attendance comes from a daily check-in or the office biometric system.
        </p>
      </PageBody>
    </AdminGuard>
  );
}
