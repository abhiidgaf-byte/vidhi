"use client";

import Link from "next/link";

import { fmtLongDay, when } from "@/lib/vidhi/format";
import { firstName, getPerson } from "@/lib/vidhi/people";
import { GROUP_ORDER, groupTasks, isDoneThisWeek, isOpen, managerCanStepIn } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AskRow, Band, CountsStrip, PageFooter, PageHero } from "../../_components/vidhi/bands";
import { PageHeader } from "../../_components/vidhi/page-header";
import { TaskActionButtons } from "../../_components/vidhi/task-actions";

const GROUP_DOT: Record<(typeof GROUP_ORDER)[number], string> = {
  Overdue: "bg-[#c9342a]",
  Today: "bg-[#e08600]",
  "Tomorrow or the day after": "bg-[#0066cc]",
  "Next week": "bg-[#8e8e93]",
};

function SideCard({ title, count, children }: Readonly<{ title: string; count?: number; children: React.ReactNode }>) {
  return (
    <section className="flex flex-col gap-2.5 rounded-[18px] bg-[#f5f5f7] px-[22px] py-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold text-[17px]">{title}</h2>
        {count !== undefined && <span className="text-[#6e6e73] text-xs">{count}</span>}
      </div>
      {children}
    </section>
  );
}

export function MyTasks() {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const bookings = useVidhiStore((s) => s.bookings);
  const openTask = useVidhiStore((s) => s.openTask);

  const mine = tasks.filter((t) => t.to === me);
  const groups = groupTasks(mine, now);
  const toConfirm = tasks.filter((t) => t.status === "review" && (t.from === me || managerCanStepIn(t, me, now)));
  const handedOn = tasks.filter(
    (t) => t.from === me && t.status === "done" && t.passedTo !== null && isDoneThisWeek(t, now),
  );
  const myBookings = bookings
    .filter((b) => b.with === me || b.by === me)
    .sort((a, b) => a.slot.getTime() - b.slot.getTime());
  const openCount = mine.filter(isOpen).length;
  const dueToday = groups.Today.length;

  const Legend = ({ c, l }: { c: string; l: string }) => (
    <span className="inline-flex items-center gap-1.5">
      <i className={`size-2 rounded-full ${c}`} />
      {l}
    </span>
  );

  return (
    <>
      <PageHeader title="My tasks" subtitle="" />
      <PageHero
        title={
          openCount === 0
            ? "You're all clear."
            : `${openCount} open ${openCount === 1 ? "task" : "tasks"}${dueToday ? `, ${dueToday} due today` : ""}.`
        }
        intro={`${fmtLongDay(now)}. Highest priority first, then deadline. Select an action to reply, finish or pass it on.`}
      />
      <CountsStrip
        items={[
          { label: "Overdue · Vidhi nudges daily", value: groups.Overdue.length, cls: "text-[#c9342a]" },
          { label: "Due today · highest priority first", value: dueToday, cls: "text-[#b25000]" },
          {
            label: "Awaiting your reply · tap “Got it”",
            value: mine.filter((t) => t.status === "sent").length,
            cls: "text-[#0066cc]",
          },
          { label: "Need your confirmation · others say they're done", value: toConfirm.length },
        ]}
      />
      <div className="bg-[#f5f5f7] px-6 pb-5">
        <div className="mx-auto flex max-w-[1200px] flex-wrap gap-[18px] text-[#333333] text-xs">
          <Legend c="bg-[#c9342a]" l="Overdue" />
          <Legend c="bg-[#e08600]" l="Due today" />
          <Legend c="bg-[#0066cc]" l="Coming up" />
          <Legend c="bg-[#1a7f37]" l="Done" />
        </div>
      </div>

      <Band bg="white" className="pt-10 pb-14">
        <div className="flex flex-wrap items-start gap-5">
          <div className="min-w-0 flex-[2_1_580px] overflow-hidden rounded-[18px] border bg-white">
            <div className="flex flex-wrap items-baseline gap-2 px-5 py-3.5">
              <h2 className="font-semibold text-[17px]">My tasks</h2>
              <span className="text-[#6e6e73] text-xs">{openCount} open · select a task for details and timeline</span>
            </div>
            {GROUP_ORDER.filter((k) => groups[k].length > 0).map((k) => (
              <div key={k}>
                <div className="flex items-center gap-2 border-[#f0f0f0] border-t bg-[#fafafc] px-5 py-2 font-semibold text-[#333333] text-xs">
                  <i className={`size-2 rounded-full ${GROUP_DOT[k]}`} />
                  {k}
                  <span className="font-normal text-[#6e6e73]">{groups[k].length}</span>
                </div>
                {groups[k].map((t) => (
                  <AskRow key={t.id} task={t} who="from" />
                ))}
              </div>
            ))}
            {openCount === 0 && (
              <div className="border-[#f0f0f0] border-t px-5 py-7 text-[#6e6e73]">You&apos;re all clear.</div>
            )}
          </div>

          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
            {toConfirm.length > 0 && (
              <SideCard title="Confirm these are done" count={toConfirm.length}>
                {toConfirm.map((t) => (
                  <div key={t.id} className="flex flex-col gap-[3px] border-[#e0e0e0] border-t pt-3">
                    <button
                      type="button"
                      onClick={() => openTask(t.id)}
                      className="self-start text-left font-semibold text-[15px] leading-[1.35] hover:underline"
                    >
                      {t.title}
                    </button>
                    <span className="text-[#6e6e73] text-xs">
                      {firstName(t.to)} marked done {t.submittedAt ? when(t.submittedAt, now) : ""}
                      {t.proofVal ? ` · ${t.proofVal}` : ""}
                      {t.from !== me ? ` · for ${firstName(t.from)}` : ""}
                    </span>
                    <TaskActionButtons task={t} className="mt-2" labels={{ confirm: "Confirm" }} />
                  </div>
                ))}
              </SideCard>
            )}
            {handedOn.length > 0 && (
              <SideCard title="Passed on" count={handedOn.length}>
                {handedOn.map((t) => {
                  const next = tasks.find((x) => x.id === t.passedTo);
                  return (
                    <div key={t.id} className="flex flex-col gap-[3px] border-[#e0e0e0] border-t pt-3">
                      <button
                        type="button"
                        onClick={() => openTask(t.id)}
                        className="self-start text-left font-semibold text-[15px] leading-[1.35] hover:underline"
                      >
                        {t.title}
                      </button>
                      <span className="text-[#6e6e73] text-xs">
                        {firstName(t.to)} passed this to {next ? firstName(next.to) : "the next person"}
                        {t.doneAt ? ` · ${when(t.doneAt, now)}` : ""}. You can still reopen.
                      </span>
                      <TaskActionButtons task={t} className="mt-2" />
                    </div>
                  );
                })}
              </SideCard>
            )}
            <SideCard title="Calendar bookings">
              {myBookings.length === 0 && (
                <span className="border-[#e0e0e0] border-t pt-3 text-[#6e6e73]">No bookings.</span>
              )}
              {myBookings.map((b) => (
                <div key={b.id} className="flex flex-col gap-[3px] border-[#e0e0e0] border-t pt-3">
                  <span className="font-semibold text-[15px]">{when(b.slot, now)} · 15 min</span>
                  <span className="text-[#6e6e73] text-xs">
                    {b.with === me ? `${getPerson(b.by).name} booked you` : `With ${getPerson(b.with).name}`} · {b.need}
                  </span>
                  <span className="text-[#6e6e73] text-xs">“{b.detail}”</span>
                </div>
              ))}
              <Link href="/dashboard/book" className="mt-1 text-[#0066cc] text-sm hover:underline">
                Book time ›
              </Link>
            </SideCard>
          </div>
        </div>
      </Band>
      <PageFooter>Demo data. Names and amounts are fictional.</PageFooter>
    </>
  );
}
