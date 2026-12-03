"use client";

import { type ReactNode, useState } from "react";

import Link from "next/link";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PERF, REOPEN } from "@/data/vidhi-analytics";
import { PEOPLE } from "@/data/vidhi-demo";
import { activityFeed, stuckChains, stuckStep } from "@/lib/vidhi/admin";
import { dayDiff, dur, fmtLongDay, when } from "@/lib/vidhi/format";
import { firstName, getFounder, getPerson, initials, isAdmin } from "@/lib/vidhi/people";
import { byPriorityThenDue, flagFor, isDoneThisWeek, isLate, isOpen, STATUS_LABEL, tone } from "@/lib/vidhi/tasks";
import { chainSteps } from "@/lib/vidhi/timeline";
import type { Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard } from "../../_components/vidhi/admin-bits";
import { Band } from "../../_components/vidhi/bands";
import { PageHeader } from "../../_components/vidhi/page-header";
import { TaskActionButtons } from "../../_components/vidhi/task-actions";

const PRIO_CHIP = {
  High: "bg-[#fdecea] text-[#b3261e]",
  Medium: "bg-[#fff1e0] text-[#8f4300]",
  Low: "bg-[#f0f0f0] text-[#333333]",
};
const CHIP: Record<string, string> = {
  late: "bg-[#fdecea] text-[#b3261e]",
  today: "bg-[#fff1e0] text-[#8f4300]",
  soon: "bg-[#e8f1fc] text-[#0066cc]",
  later: "bg-[#f0f0f0] text-[#333333]",
  done: "bg-[#e6f4ea] text-[#1a7f37]",
};
const DOT: Record<string, string> = {
  late: "bg-[#c9342a]",
  today: "bg-[#e08600]",
  soon: "bg-[#0066cc]",
  later: "bg-[#8e8e93]",
  done: "bg-[#1a7f37]",
};
const FEED_COLOUR = {
  Escalated: "text-[#c9342a]",
  Reminder: "text-[#6e6e73]",
  Nudge: "text-[#b25000]",
  Reopened: "text-[#b25000]",
};
const rateColour = (v: number) => (v >= 85 ? "#1a7f37" : v >= 70 ? "#e08600" : "#c9342a");

export function Overview() {
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const chains = useVidhiStore((s) => s.chains);
  const openTask = useVidhiStore((s) => s.openTask);
  const [spot, setSpot] = useState<Record<number, "ok" | "flag">>({});
  const [q, setQ] = useState("");

  const founderId = getFounder().id;
  const team = PEOPLE.filter((p) => !p.admin);
  const teamTasks = tasks.filter((t) => !isAdmin(t.to));
  const late = teamTasks.filter((t) => isLate(t, now));
  const reviewCount = tasks.filter((t) => t.status === "review").length;
  const stuck = stuckChains(chains, tasks, now);

  // What is waiting on the founder: asks to him that he has not finished, and work he must confirm.
  const mine = [
    ...tasks
      .filter((t) => t.to === founderId && (t.status === "sent" || t.status === "accepted"))
      .map((t) => ({ t, since: t.created, review: false })),
    ...tasks
      .filter((t) => t.from === founderId && t.status === "review")
      .map((t) => ({ t, since: t.submittedAt ?? t.created, review: true })),
  ]
    .sort((a, b) => a.since.getTime() - b.since.getTime())
    .slice(0, 3);
  const longest = Math.max(0, ...mine.map((m) => now.getTime() - m.since.getTime()));

  const attention = teamTasks
    .filter(
      (t) =>
        isLate(t, now) ||
        t.status === "blocked" ||
        (t.status === "sent" && now.getTime() - t.created.getTime() > 48 * 3600e3),
    )
    .sort(byPriorityThenDue);

  const pickups = PEOPLE.map((p) => ({ p, v: PERF[p.id].pickupHours })).sort((a, b) => b.v - a.v);
  const maxPickup = pickups[0].v;

  const spotChecks = tasks.filter((t) => t.status === "done").slice(-3);
  const feed = activityFeed(tasks, now, firstName, (id) => (id === founderId ? null : founderId)).slice(0, 7);

  const query = q.trim().toLowerCase();
  const shownTeam = team.filter((p) => !query || `${p.name} ${p.role} ${p.dept}`.toLowerCase().includes(query));

  const waitColour = (h: number) => (h >= 24 ? "text-[#c9342a]" : h >= 12 ? "text-[#b25000]" : "text-[#6e6e73]");

  // What the team is stuck on: blocked asks first, then handoffs where the open step is late or unanswered.
  const teamWaits: { t: Task; label: string; title: string; body: string; late: boolean }[] = [];
  for (const t of teamTasks.filter((x) => x.status === "blocked")) {
    teamWaits.push({
      t,
      label: "Blocked",
      title: t.title,
      body: `${firstName(t.to)} is waiting${t.reason ? `: ${t.reason}` : "."}`,
      late: false,
    });
  }
  for (const c of stuck) {
    const step = stuckStep(c, tasks, now);
    if (!step || step.to === founderId || teamWaits.some((w) => w.t.id === step.id)) continue;
    teamWaits.push({
      t: step,
      label: `Waiting ${dur(now.getTime() - step.created.getTime())}`,
      title: c.name,
      body:
        step.status === "sent"
          ? `${firstName(step.to)} hasn't picked up ${step.title.toLowerCase()}.`
          : `${firstName(step.to)} is late on ${step.title.toLowerCase()}.`,
      late: isLate(step, now),
    });
  }
  teamWaits.splice(3);

  // Timelines for the handoffs at risk. Bars share one scale so they compare fairly.
  const timelines = stuck.map((c) => ({ c, ...chainSteps(c, tasks, now) }));
  const scale = Math.max(1, ...timelines.flatMap((x) => x.rows.map((r) => r.wait + r.work)));

  const counts: [string, number, string][] = [
    ["Open asks across the accounts team", teamTasks.filter(isOpen).length, ""],
    ["Overdue, past deadline", late.length, "text-[#c9342a]"],
    ["Waiting for confirmation", reviewCount, ""],
    ["Confirmed this week", tasks.filter((t) => isDoneThisWeek(t, now)).length, "text-[#1a7f37]"],
  ];

  return (
    <AdminGuard>
      <PageHeader title="Overview" subtitle="" />

      {/* 1. Hero: your decisions, and what the team is waiting on */}
      <Band bg="white" className="pt-10 pb-11">
        <div className="flex flex-col gap-6">
          <span className="text-[#6e6e73] text-[13px]">
            {firstName(founderId)} · {fmtLongDay(now)} · {late.length} overdue, {reviewCount} waiting for confirmation,{" "}
            {stuck.length} {stuck.length === 1 ? "handoff" : "handoffs"} stuck
          </span>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="overflow-hidden rounded-[18px] border bg-white">
              <header className="flex items-center gap-2.5 border-b px-5 py-4">
                <h2 className="font-semibold text-[20px] tracking-[-0.01em]">Your decisions</h2>
                <span className="rounded-full bg-[#e8f1fc] px-2 py-0.5 font-semibold text-[#0066cc] text-xs">
                  {mine.length}
                </span>
                {mine.length > 0 && <span className="ml-auto text-[#6e6e73] text-xs">Longest wait {dur(longest)}</span>}
              </header>
              {mine.length === 0 && <p className="px-5 py-8 text-center text-[#6e6e73]">Nothing is waiting on you.</p>}
              {mine.map(({ t, since, review }, i) => {
                const hrs = (now.getTime() - since.getTime()) / 3600e3;
                const tn = tone(t, now);
                return (
                  <div
                    key={t.id}
                    className={`flex flex-wrap items-center gap-x-4 gap-y-3 border-b px-5 py-4 last:border-0 ${
                      i === 0 ? "bg-[#f1f7ff]" : ""
                    }`}
                  >
                    <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 font-semibold text-[11px] ${CHIP[tn]}`}>
                          {tn === "late" ? "Overdue" : `Due ${when(t.due, now).toLowerCase()}`}
                        </span>
                        <span className={`font-semibold text-xs ${waitColour(hrs)}`}>
                          Waiting {dur(now.getTime() - since.getTime())}
                        </span>
                        {i === 0 && <span className="font-semibold text-[#0066cc] text-xs">Start here</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => openTask(t.id)}
                        className="self-start text-left font-semibold text-[17px] leading-[1.3] hover:underline"
                      >
                        {t.title}
                      </button>
                      <span className="text-[#6e6e73] text-[13px] leading-[1.45]">
                        {review ? `${getPerson(t.to).name} marked it done` : `From ${getPerson(t.from).name}`}
                        {t.chain ? ` · ${t.chain}` : ""}
                        {review && t.proofVal ? ` · ${t.proofVal}` : ""}
                        {!review && t.proof ? ` · needs: ${t.proof.toLowerCase()}` : ""}
                      </span>
                    </div>
                    <Button
                      variant={i === 0 ? "default" : "outline"}
                      size="lg"
                      onClick={() => openTask(t.id)}
                      className="flex-none"
                    >
                      {review ? "Review proof" : "Review request"}
                    </Button>
                  </div>
                );
              })}
            </section>

            <section className="overflow-hidden rounded-[18px] border bg-white">
              <header className="border-b px-5 py-4">
                <h2 className="font-semibold text-[20px] tracking-[-0.01em]">Waiting on the team</h2>
              </header>
              {teamWaits.length === 0 && (
                <p className="px-5 py-8 text-center text-[#6e6e73]">Nothing is stuck with the team.</p>
              )}
              {teamWaits.map((w) => (
                <button
                  key={w.t.id}
                  type="button"
                  onClick={() => openTask(w.t.id)}
                  className="flex w-full flex-col items-start gap-1 border-b px-5 py-4 text-left hover:bg-[#f5f5f7]"
                >
                  <span className={`font-semibold text-xs ${w.late ? "text-[#c9342a]" : "text-[#b25000]"}`}>
                    {w.label}
                  </span>
                  <span className="font-semibold text-[15px] leading-[1.3]">{w.title}</span>
                  <span className="text-[#6e6e73] text-[13px] leading-[1.45]">{w.body}</span>
                </button>
              ))}
              <Link
                href="/dashboard/handoffs"
                className="block px-5 py-3.5 font-semibold text-[#0066cc] text-[13px] hover:underline"
              >
                View all handoffs →
              </Link>
            </section>
          </div>
        </div>
      </Band>

      {/* Counts */}
      <Band bg="parchment" className="py-7">
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {counts.map(([label, v, cls]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <span className={`font-semibold text-[32px] leading-[1.1] tracking-[-0.02em] ${cls}`}>{v}</span>
              <span className="text-[#333333] text-[13px]">{label}</span>
            </div>
          ))}
        </div>
      </Band>

      {/* 2. Needs attention */}
      <Band bg="white" className="py-14">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-semibold text-[28px] leading-[1.14] tracking-[-0.02em]">
              Needs attention <span className="font-normal text-[#6e6e73]">{attention.length}</span>
            </h2>
            <p className="text-[#333333] text-[17px] leading-[1.47]">
              Overdue, blocked, or no reply for two days. Sorted by priority, then deadline.
            </p>
          </div>
          <div className="overflow-hidden rounded-[18px] border bg-white">
            {attention.length === 0 && (
              <p className="px-5 py-6 text-center text-[#6e6e73]">Nothing needs you right now.</p>
            )}
            {attention.map((t: Task) => {
              const tn = tone(t, now);
              const days = -dayDiff(t.due, now);
              const flag = flagFor(t, now);
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-[#f0f0f0] border-b px-5 py-3.5 last:border-0"
                >
                  <span aria-hidden className={`size-2 flex-none rounded-full ${DOT[tn]}`} />
                  <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-[3px]">
                    <button
                      type="button"
                      onClick={() => openTask(t.id)}
                      className="self-start text-left font-semibold text-[15px] leading-[1.35] hover:underline"
                    >
                      {t.title}
                    </button>
                    <span className="text-[#6e6e73] text-[13px] leading-[1.4]">
                      {t.prio} · {getPerson(t.to).name} · {STATUS_LABEL[t.status]}
                      {flag ? ` · ${flag}` : ""}
                    </span>
                    {t.status === "blocked" && t.reason && (
                      <span className="mt-0.5 self-start rounded-lg bg-[#f5f5f7] px-2.5 py-1 text-[#333333] text-xs leading-[1.4]">
                        Blocked: {t.reason}
                      </span>
                    )}
                  </div>
                  <span className={`whitespace-nowrap rounded-full px-2.5 py-[3px] font-semibold text-xs ${CHIP[tn]}`}>
                    {tn === "late" && days > 0
                      ? `${days} day${days > 1 ? "s" : ""} late`
                      : `Due ${when(t.due, now).toLowerCase()}`}
                  </span>
                  <div className="flex min-w-[100px] flex-none justify-end">
                    <TaskActionButtons task={t} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Band>

      {/* 3. Dark band: where time is lost */}
      <Band bg="parchment" className="py-14">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-semibold text-[28px] leading-[1.14] tracking-[-0.02em]">Where time is lost</h2>
              <p className="text-[#6e6e73] text-[17px] leading-[1.47]">
                {stuck.length} {stuck.length === 1 ? "handoff" : "handoffs"} at risk. Every gap between people is
                measured.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-[18px] text-[#6e6e73] text-xs">
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2.5 rounded-[3px] bg-[#fdba74]" />
                Waiting to be picked up
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="size-2.5 rounded-[3px] bg-[#93c5fd]" />
                Being worked on
              </span>
              <Link href="/dashboard/handoffs" className="text-[#0066cc] text-[13px] hover:underline">
                All handoffs ›
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap items-stretch gap-4">
            <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5 rounded-[18px] bg-white border p-6">
              {timelines.length === 0 && <p className="text-[#6e6e73]">All handoffs moving.</p>}
              {timelines.map(({ c, rows, total }) => (
                <div key={c.id} className="flex flex-col gap-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-[15px]">{c.name}</span>
                    <span className="text-[#6e6e73] text-xs">Running for {dur(total)}</span>
                  </div>
                  {rows.map(({ task, wait, work, worst }) => (
                    <div key={task.id} className="flex flex-wrap items-center gap-3">
                      <div className="flex min-w-0 flex-[0_0_210px] items-center gap-2.5">
                        <span className="grid size-7 flex-none place-items-center rounded-full bg-[#e8e8ed] font-semibold text-[11px]">
                          {initials(task.to)}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="font-semibold text-[13px]">{getPerson(task.to).name}</span>
                          <span className="truncate text-[#6e6e73] text-xs">{task.title}</span>
                        </span>
                      </div>
                      <div className="flex h-2.5 min-w-[150px] flex-[1_1_180px] overflow-hidden rounded-full bg-[#e8e8ed]">
                        <i
                          className="block h-full bg-[#fdba74]"
                          style={{ width: `${Math.min(100, (wait / scale) * 100)}%` }}
                        />
                        <i
                          className="block h-full bg-[#93c5fd]"
                          style={{ width: `${Math.min(100, (work / scale) * 100)}%` }}
                        />
                      </div>
                      <div className="flex-[0_0_190px] text-[#6e6e73] text-xs">
                        Waited {dur(wait)} · worked {dur(work)}
                        {worst && <span className="block font-semibold text-[#c9342a]">Most time lost</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 rounded-[18px] bg-white border p-6">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-semibold text-[15px]">Average pickup time</h3>
                <span className="text-[#6e6e73] text-xs">Time before an ask is picked up, 30 days</span>
              </div>
              {pickups.map(({ p, v }) => (
                <div key={p.id} className="flex items-center gap-2.5">
                  <span className="w-28 flex-none text-xs">{`${firstName(p.id)}${p.admin ? " (approvals)" : ""}`}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-[#e8e8ed]">
                    <div
                      className="h-1.5 rounded-full"
                      style={{
                        width: `${(v / maxPickup) * 100}%`,
                        background: v === maxPickup ? "#c9342a" : "#b0b0b5",
                      }}
                    />
                  </div>
                  <span className="w-7 flex-none text-right font-semibold text-xs">{v}h</span>
                </div>
              ))}
              <span className="text-[#6e6e73] text-[13px] leading-[1.45]">
                Asks waiting on the founder take longest, mostly cheque signing and approvals.
              </span>
            </div>
          </div>
        </div>
      </Band>

      {/* 4. Accounts team */}
      <Band bg="parchment" className="py-14">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-semibold text-[28px] leading-[1.14] tracking-[-0.02em]">Accounts team</h2>
              <p className="text-[#333333] text-[17px] leading-[1.47]">
                {team.length} people. Select a name for their full profile.
              </p>
            </div>
            <div className="flex h-9 min-w-[260px] items-center gap-2 rounded-full border border-[#d2d2d7] bg-white px-3.5">
              <Search className="size-3.5 text-[#6e6e73]" aria-hidden />
              <label htmlFor="team-q" className="sr-only">
                Search people
              </label>
              <input
                id="team-q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, role or department"
                className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-[18px] border bg-white">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-[#fafafc] text-left text-[#6e6e73] text-xs [&>th]:border-b [&>th]:px-4 [&>th]:py-2.5 [&>th]:font-semibold">
                  <th>Person</th>
                  <th className="text-right">Open</th>
                  <th className="text-right">Overdue</th>
                  <th className="text-right">To confirm</th>
                  <th>On-time rate</th>
                  <th className="text-right">Avg pickup</th>
                  <th className="text-right">Reopen rate</th>
                </tr>
              </thead>
              <tbody className="[&>tr:last-child>td]:border-0 [&>tr>td]:border-[#f0f0f0] [&>tr>td]:border-b [&>tr>td]:px-4 [&>tr>td]:py-3">
                {shownTeam.map((p) => {
                  const own = tasks.filter((t) => t.to === p.id);
                  const l = own.filter((t) => isLate(t, now)).length;
                  const rate = PERF[p.id].onTime;
                  return (
                    <tr key={p.id}>
                      <td>
                        <Link
                          href={`/dashboard/people/${p.id}`}
                          className="flex items-center gap-2.5 text-[#1d1d1f] hover:no-underline"
                        >
                          <span className="grid size-8 place-items-center rounded-full bg-[#f0f0f0] font-semibold text-xs">
                            {initials(p.id)}
                          </span>
                          <span className="flex flex-col">
                            <span className="font-semibold">{p.name}</span>
                            <span className="text-[#6e6e73] text-xs">{p.role}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-right">{own.filter(isOpen).length}</td>
                      <td className={`text-right ${l ? "font-semibold text-[#c9342a]" : ""}`}>{l}</td>
                      <td className="text-right">{own.filter((t) => t.status === "review").length}</td>
                      <td>
                        <div className="flex min-w-[140px] items-center gap-2.5">
                          <div className="h-1.5 flex-1 rounded-full bg-[#f0f0f0]">
                            <div
                              className="h-1.5 rounded-full"
                              style={{ width: `${rate}%`, background: rateColour(rate) }}
                            />
                          </div>
                          <span className="w-9 text-right font-semibold">{rate}%</span>
                        </div>
                      </td>
                      <td className="text-right">{PERF[p.id].pickup}</td>
                      <td className={`text-right ${REOPEN[p.id] >= 10 ? "font-semibold text-[#c9342a]" : ""}`}>
                        {REOPEN[p.id]}%
                      </td>
                    </tr>
                  );
                })}
                {shownTeam.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-[#6e6e73]">
                      No one matches that search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Band>

      {/* 5. Spot check + activity */}
      <Band bg="white" className="py-14">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-1 rounded-[18px] bg-[#f5f5f7] px-6 py-[22px]">
            <div className="mb-2 flex flex-col gap-0.5">
              <h2 className="font-semibold text-[21px] leading-[1.19]">Spot check</h2>
              <span className="text-[#6e6e73] text-[13px]">3 random confirmed tasks. Make sure done means done.</span>
            </div>
            {spotChecks.map((t) => (
              <div key={t.id} className="flex flex-col gap-0.5 border-[#e0e0e0] border-t py-3">
                <button
                  type="button"
                  onClick={() => openTask(t.id)}
                  className="self-start text-left font-semibold text-[15px] leading-[1.35] hover:underline"
                >
                  {t.title}
                </button>
                <span className="text-[#6e6e73] text-[13px]">
                  {getPerson(t.to).name}
                  {t.proofVal ? ` · proof: ${t.proofVal}` : ""}
                </span>
                {spot[t.id] === "ok" && (
                  <span className="mt-1 font-semibold text-[#1a7f37] text-[13px]">Checked, looks right</span>
                )}
                {spot[t.id] === "flag" && (
                  <span className="mt-1 font-semibold text-[#c9342a] text-[13px]">Flagged for follow-up</span>
                )}
                {!spot[t.id] && (
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSpot((s) => ({ ...s, [t.id]: "ok" }))}
                      className="min-h-[34px] rounded-full bg-[#0066cc] px-4 text-[13px] text-white"
                    >
                      Looks right
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpot((s) => ({ ...s, [t.id]: "flag" }))}
                      className="min-h-[34px] rounded-full border border-[#0066cc] px-4 text-[#0066cc] text-[13px]"
                    >
                      Flag
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-1 rounded-[18px] bg-[#f5f5f7] px-6 py-[22px]">
            <div className="mb-2 flex flex-col gap-0.5">
              <h2 className="font-semibold text-[21px] leading-[1.19]">Vidhi activity</h2>
              <span className="text-[#6e6e73] text-[13px]">Reminders and escalations sent for you today</span>
            </div>
            {feed.length === 0 && (
              <span className="border-[#e0e0e0] border-t py-3 text-[#6e6e73]">No reminders sent today.</span>
            )}
            {feed.map((f) => (
              <div key={`${f.kind}-${f.taskId}`} className="flex flex-col gap-0.5 border-[#e0e0e0] border-t py-3">
                <span className={`font-semibold text-xs ${FEED_COLOUR[f.kind]}`}>{f.kind} · today</span>
                <span className="text-sm leading-[1.45]">
                  {f.kind === "Escalated" && "Told "}
                  {f.kind === "Reminder" && "Reminded "}
                  {f.kind === "Nudge" && "Daily nudge to "}
                  {f.who && <b>{f.who}</b>}
                  {f.kind === "Nudge" ? ": " : " "}
                  {f.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Band>

      <footer className="bg-[#f5f5f7] px-6 py-8">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap justify-between gap-4 text-[#6e6e73] text-xs leading-[1.4]">
          <span>
            Demo data · no login. Names and figures are fictional. Timeline hours come from the demo&apos;s task data;
            rates and counts are samples.
          </span>
          <span>Vidhi · VTPL</span>
        </div>
      </footer>
    </AdminGuard>
  );
}
