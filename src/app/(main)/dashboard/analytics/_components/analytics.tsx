"use client";

import { useState } from "react";

import { cn } from "cn";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ASK_DATA,
  BY_PERSON_DONE_RIGHT,
  DONE_PER_WEEK,
  DONE_RIGHT,
  FOUNDER_WAIT,
  FOUNDER_WAIT_BY_TYPE,
  HANDOFF_GRID,
  HANDOFF_PEOPLE,
  PERF,
  REOPEN,
  TARGETS,
  TIME_LOST,
  TREND,
  WAIT_BY_PROCESS,
  WAIT_SPLIT,
  weekLabel,
} from "@/data/vidhi-analytics";
import { PEOPLE } from "@/data/vidhi-demo";
import { dur, when } from "@/lib/vidhi/format";
import { firstName } from "@/lib/vidhi/people";
import { isOpen, tone } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard, Drives, HBar, Legend, Lever, PersonLink, rateColour } from "../../_components/vidhi/admin-bits";
import { DuePill } from "../../_components/vidhi/badges";
import { EmptyNote, Panel } from "../../_components/vidhi/kpi-card";
import { PageBody, PageHeader } from "../../_components/vidhi/page-header";

interface Hero {
  key: string;
  label: string;
  value: string;
  delta: string;
  good: boolean;
  compare: string;
  target: number;
  targetText: string;
  badge: [string, "amber" | "red"];
  series: number[];
  help: string;
}

const HEROES: Hero[] = [
  {
    key: "right",
    label: "Done right, on time",
    value: `${DONE_RIGHT.at(-1)}%`,
    delta: "▲ 7 pts",
    good: true,
    compare: "vs 67% last month",
    target: TARGETS.doneRight,
    targetText: `Target ${TARGETS.doneRight}%`,
    badge: ["Below target", "amber"],
    series: DONE_RIGHT,
    help: "Asks confirmed done by the deadline and not sent back, out of all asks that were due.",
  },
  {
    key: "lost",
    label: "Time lost waiting",
    value: `${TIME_LOST.at(-1)}h`,
    delta: "▼ 7h",
    good: true,
    compare: "per task, vs 26h",
    target: TARGETS.timeLost,
    targetText: `Target under ${TARGETS.timeLost}h`,
    badge: ["Below target", "amber"],
    series: TIME_LOST,
    help: "Hours a task sits with nobody working on it: before pickup, between handoffs, blocked, or waiting to be confirmed.",
  },
  {
    key: "founder",
    label: "Team waiting on you",
    value: `${FOUNDER_WAIT.at(-1)}h`,
    delta: "▲ 2h",
    good: false,
    compare: "avg per approval, vs 12h",
    target: TARGETS.founderWait,
    targetText: `Target under ${TARGETS.founderWait}h`,
    badge: ["Needs action", "red"],
    series: FOUNDER_WAIT,
    help: "How long asks that need the founder wait before he acts on them.",
  },
];

const LINE_CONFIG = { v: { label: "Done right, on time", color: "var(--color-blue-600)" } } satisfies ChartConfig;
const BAR_CONFIG = { v: { label: "Tasks done", color: "var(--color-blue-600)" } } satisfies ChartConfig;
const SPARK_CONFIG = { v: { label: "Value", color: "var(--color-blue-600)" } } satisfies ChartConfig;

function Spark({ series, target }: Readonly<{ series: number[]; target: number }>) {
  const data = series.map((v, i) => ({ i, v }));
  const all = [...series, target];
  return (
    <ChartContainer config={SPARK_CONFIG} className="mt-2 aspect-auto h-10 w-full">
      <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <YAxis hide domain={[Math.min(...all) - 1, Math.max(...all) + 1]} />
        <ReferenceLine y={target} stroke="var(--color-slate-400)" strokeDasharray="3 3" />
        <Line
          type="monotone"
          dataKey="v"
          stroke="var(--color-v)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}

function HeroCard({
  hero,
  on,
  live,
  onClick,
}: Readonly<{ hero: Hero; on: boolean; live?: number; onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={hero.help}
      className={cn(
        "flex flex-col gap-0.5 rounded-[18px] border bg-card px-4 py-3.5 text-left shadow-xs transition hover:border-blue-300",
        on && "border-primary ring-3 ring-blue-100",
      )}
    >
      <span className="flex items-center gap-2 font-medium text-[13px]">
        {hero.label}
        <span
          className={cn(
            "ml-auto rounded-full px-2 py-0.5 font-medium text-xs",
            hero.badge[1] === "red" ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700",
          )}
        >
          {hero.badge[0]}
        </span>
      </span>
      <span className="font-semibold text-3xl leading-tight">{hero.value}</span>
      <span className="text-muted-foreground text-xs">
        <b className={hero.good ? "text-green-700" : "text-red-600"}>{hero.delta}</b> {hero.compare}
      </span>
      <Spark series={hero.series} target={hero.target} />
      <span className="text-muted-foreground text-xs">
        {hero.targetText}
        {live !== undefined ? ` · ${live} waiting now` : ""}
      </span>
    </button>
  );
}

function DoneRightDrill({ now }: Readonly<{ now: Date }>) {
  const data = DONE_RIGHT.map((v, i) => ({ week: weekLabel(i, now), v }));
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Panel title="Done right, on time · last 12 weeks">
        <div className="p-4">
          <ChartContainer config={LINE_CONFIG} className="aspect-auto h-60 w-full">
            <LineChart data={data} margin={{ top: 16, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-slate-100)" />
              <XAxis dataKey="week" tickLine={false} axisLine={false} interval={2} fontSize={11} />
              <YAxis
                domain={[55, 90]}
                ticks={[60, 70, 80, 90]}
                tickFormatter={(v) => `${v}%`}
                tickLine={false}
                axisLine={false}
                width={40}
                fontSize={11}
              />
              <ReferenceLine
                y={TARGETS.doneRight}
                stroke="var(--color-slate-400)"
                strokeDasharray="4 4"
                label={{ value: `Target ${TARGETS.doneRight}%`, position: "insideTopRight", fontSize: 11 }}
              />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => `${v}%`} />} />
              <Line
                type="monotone"
                dataKey="v"
                stroke="var(--color-v)"
                strokeWidth={2}
                dot={{ r: 3 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
        </div>
      </Panel>
      <Panel title="By person" note="Last 30 days">
        <div className="flex flex-col gap-3 p-4">
          <div>
            {BY_PERSON_DONE_RIGHT.map(([n, v]) => (
              <HBar key={n} label={n} value={v} max={100} className={rateColour(v)} display={`${v}%`} />
            ))}
          </div>
          <Drives>
            Vidhi's reminders push this up. Work sent back pushes it down: each reopened task costs about 1.5 days.
            Anil's expense claims are reopened most often.
          </Drives>
          <Lever title="Require proof for expense claims">
            A photo of every bill before “Mark done”. That targets most of Anil's reopened tasks.
          </Lever>
        </div>
      </Panel>
    </div>
  );
}

function TimeLostDrill() {
  const processMax = Math.max(...WAIT_BY_PROCESS.map((r) => r[1] + r[3] + r[4]));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Where the 19 hours go" note="Avg per task, last 30 days">
        <div className="flex flex-col gap-3 p-4">
          <div>
            {WAIT_SPLIT.map(([label, v], i) => (
              <HBar
                key={label}
                label={label}
                value={v}
                max={8}
                className={["bg-orange-300", "bg-orange-500", "bg-slate-400", "bg-violet-400"][i]}
                display={`${v}h`}
              />
            ))}
          </div>
          <Drives>
            Every handoff restarts the clock. The payment run has three handoffs and an approval, so it waits the
            longest. Reminders after 24 hours set the floor.
          </Drives>
        </div>
      </Panel>
      <Panel title="Waiting time by process" note="Hours nobody is working">
        <div className="flex flex-col gap-3 p-4">
          <div>
            {WAIT_BY_PROCESS.map(([name, pickup, worked, blocked, confirm]) => {
              const wait = pickup + blocked + confirm;
              return (
                <HBar
                  key={name}
                  label={name}
                  value={wait}
                  max={processMax}
                  className="bg-orange-300"
                  display={`${wait}h`}
                />
              );
            })}
          </div>
          <Lever title="Remind after 4 hours, not 24">
            Most tasks are picked up on the first nudge, so an earlier nudge removes most of the wait before pickup.
          </Lever>
        </div>
      </Panel>
    </div>
  );
}

function FounderDrill({ now }: Readonly<{ now: Date }>) {
  const tasks = useVidhiStore((s) => s.tasks);
  const openTask = useVidhiStore((s) => s.openTask);
  const queue = tasks
    .filter((t) => t.to === "vikram" && isOpen(t) && t.status !== "review")
    .sort((a, b) => a.created.getTime() - b.created.getTime());
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Waiting on you right now" count={queue.length} note="Live">
        {queue.length ? (
          <ul className="divide-y">
            {queue.map((t) => (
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
                    From {firstName(t.from)} · waiting {dur(now.getTime() - t.created.getTime())}
                  </div>
                </div>
                <DuePill tone={tone(t, now)}>{when(t.due, now)}</DuePill>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyNote>Nothing is waiting on you.</EmptyNote>
        )}
        <div className="border-t p-4">
          <Drives>
            The more that needs your sign-off, the longer your queue gets. The team then chases you in person, which
            interrupts you and slows you down further. Each new approval rule makes this loop stronger.
          </Drives>
        </div>
      </Panel>
      <Panel title="What makes up the 14 hours" note="Avg wait per approval type">
        <div className="flex flex-col gap-3 p-4">
          <div>
            {FOUNDER_WAIT_BY_TYPE.map(([label, v]) => (
              <HBar
                key={label}
                label={label}
                value={v}
                max={9}
                className={v > 5 ? "bg-red-600" : "bg-amber-500"}
                display={`${v}h`}
              />
            ))}
          </div>
          <Lever title="Let Ravi approve payments under ₹50,000">
            That removes about 45% of what waits on you. A fixed 11 am signing slot each day handles the rest.
          </Lever>
        </div>
      </Panel>
    </div>
  );
}

const grade = (v: number, good: number, ok: number, lowerIsBetter = false) => {
  const g = lowerIsBetter ? v <= good : v >= good;
  const o = lowerIsBetter ? v <= ok : v >= ok;
  return g ? "bg-green-50 text-green-700" : o ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600";
};

function MoreAnalytics({ now }: Readonly<{ now: Date }>) {
  const tasks = useVidhiStore((s) => s.tasks);
  const [q, setQ] = useState(0);
  const team = PEOPLE.filter((p) => !p.admin);
  const bars = DONE_PER_WEEK.map((v, i) => ({ week: weekLabel(i, now), v }));
  const load = PEOPLE.map((p) => {
    const m = tasks.filter((t) => t.to === p.id && isOpen(t));
    return { p, v: (["High", "Medium", "Low"] as const).map((x) => m.filter((t) => t.prio === x).length) };
  }).sort((a, b) => b.v.reduce((x, y) => x + y) - a.v.reduce((x, y) => x + y));
  const loadMax = Math.max(...load.map((r) => r.v.reduce((x, y) => x + y)), 1);
  const cellClass = (v: number) =>
    v < 4
      ? "bg-blue-50 text-blue-900"
      : v < 7
        ? "bg-blue-200 text-blue-900"
        : v < 11
          ? "bg-blue-400 text-white"
          : v < 15
            ? "bg-blue-600 text-white"
            : "bg-blue-900 text-white";

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="rounded-[18px] border bg-card p-4 text-[13px] shadow-xs">
        <b>Why these three numbers.</b> Work moves from asked, to picked up, to done, to confirmed. Promises kept is the
        outcome. Waiting time is the delay that causes it to slip. The founder's queue is the bottleneck that everything
        else runs through. Task counts and busyness were left out on purpose, because they reward doing more, not
        delivering better.
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Tasks completed per week">
          <div className="p-4">
            <ChartContainer config={BAR_CONFIG} className="aspect-auto h-52 w-full">
              <BarChart data={bars} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-slate-100)" />
                <XAxis dataKey="week" tickLine={false} axisLine={false} interval={2} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} width={28} fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="v" fill="var(--color-v)" radius={4} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>
          </div>
        </Panel>
        <Panel title="Handoff delays" note="Avg hours before pickup">
          <div className="overflow-x-auto p-4">
            <div className="grid min-w-80 grid-cols-6 gap-1 text-center text-xs">
              <div />
              {HANDOFF_PEOPLE.map((n) => (
                <div key={n} className="font-semibold text-muted-foreground">
                  to {firstName(n)}
                </div>
              ))}
              {HANDOFF_GRID.map((row, i) => (
                <div key={HANDOFF_PEOPLE[i]} className="contents">
                  <div className="self-center text-right font-semibold text-muted-foreground">
                    {firstName(HANDOFF_PEOPLE[i])}
                  </div>
                  {row.map((v, j) =>
                    v === null ? (
                      <div
                        key={HANDOFF_PEOPLE[j]}
                        className="grid h-9 place-items-center rounded-md bg-muted text-slate-300"
                      >
                        {i === j ? "" : "–"}
                      </div>
                    ) : (
                      <div
                        key={HANDOFF_PEOPLE[j]}
                        title={`${firstName(HANDOFF_PEOPLE[i])} → ${firstName(HANDOFF_PEOPLE[j])}: waits ${v}h on average`}
                        className={cn("grid h-9 place-items-center rounded-md font-semibold", cellClass(v))}
                      >
                        {v}h
                      </div>
                    ),
                  )}
                </div>
              ))}
            </div>
            <p className="mt-3 text-muted-foreground text-xs">
              Read across: who passed it on. Read down: who picked it up.
            </p>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Team scorecard" note="Last 30 days">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-4">Person</TableHead>
                <TableHead className="text-right">Done</TableHead>
                <TableHead className="text-right">On time</TableHead>
                <TableHead className="text-right">Pickup</TableHead>
                <TableHead className="text-right">Reopened</TableHead>
                <TableHead className="text-right">Open now</TableHead>
                <TableHead className="px-4">Trend</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {team.map((p) => {
                const t = TREND[p.id];
                const up = t.at(-1)! >= t[0];
                const lo = Math.min(...t) - 2;
                const hi = Math.max(...t) + 2;
                const pts = t.map((v, i) => `${i * 16 + 2},${22 - ((v - lo) / (hi - lo)) * 20}`).join(" ");
                return (
                  <TableRow key={p.id}>
                    <TableCell className="px-4">
                      <PersonLink id={p.id} />
                    </TableCell>
                    <TableCell className="text-right">{PERF[p.id].done}</TableCell>
                    <TableCell className="text-right">
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-semibold text-xs",
                          grade(PERF[p.id].onTime, 85, 75),
                        )}
                      >
                        {PERF[p.id].onTime}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-semibold text-xs",
                          grade(PERF[p.id].pickupHours, 4, 8, true),
                        )}
                      >
                        {PERF[p.id].pickup}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 font-semibold text-xs",
                          grade(REOPEN[p.id], 5, 9, true),
                        )}
                      >
                        {REOPEN[p.id]}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {tasks.filter((x) => x.to === p.id && isOpen(x)).length}
                    </TableCell>
                    <TableCell className="px-4">
                      <svg width="84" height="24" role="img" aria-label={up ? "Improving" : "Declining"}>
                        <title>{`On time, last 6 weeks: ${t.join("%, ")}%`}</title>
                        <polyline fill="none" stroke={up ? "#15803d" : "#dc2626"} strokeWidth="2" points={pts} />
                      </svg>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Panel>
        <Panel title="Workload right now" note="Live">
          <div className="p-4">
            {load.map(({ p, v }) => {
              const total = v[0] + v[1] + v[2];
              return (
                <div
                  key={p.id}
                  className="grid grid-cols-[70px_minmax(0,1fr)_28px] items-center gap-3 py-1.5 text-[13px]"
                >
                  <span className="font-medium">{firstName(p.id)}</span>
                  <div
                    className="flex h-4 overflow-hidden rounded-full bg-muted"
                    style={{ width: `${(total / loadMax) * 100}%` }}
                  >
                    {[
                      [v[0], "bg-blue-800", "high"],
                      [v[1], "bg-blue-400", "medium"],
                      [v[2], "bg-blue-200", "low"],
                    ]
                      .filter((x) => x[0])
                      .map((x) => (
                        <i
                          key={String(x[2])}
                          className={cn("block", String(x[1]))}
                          style={{ flex: Number(x[0]) }}
                          title={`${firstName(p.id)}: ${x[0]} ${x[2]} priority`}
                        />
                      ))}
                  </div>
                  <span className="text-right font-semibold">{total}</span>
                </div>
              );
            })}
            <div className="mt-2">
              <Legend
                items={[
                  ["bg-blue-800", "High"],
                  ["bg-blue-400", "Medium"],
                  ["bg-blue-200", "Low"],
                ]}
              />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Ask your data" note="Demo answers · real answers come from Vidhi's records in step 3">
        <div className="flex flex-col gap-3 p-4">
          <Input value={ASK_DATA[q][0]} readOnly aria-label="Question" />
          <div className="flex flex-wrap gap-1.5">
            {ASK_DATA.map(([question], i) =>
              i === q ? null : (
                <Button key={question} size="sm" variant="outline" onClick={() => setQ(i)}>
                  {question}
                </Button>
              ),
            )}
          </div>
          <div className="rounded-lg bg-muted/50 px-4 py-3 text-[13px]">
            <b>{ASK_DATA[q][1][0]}</b>
            <ol className="mt-1 list-decimal pl-5">
              {ASK_DATA[q][1].slice(1).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <div className="mt-2 text-muted-foreground text-xs">Demo answer</div>
          </div>
        </div>
      </Panel>

      <Panel title="How each number is measured">
        <dl className="grid gap-3 p-4 text-[13px] md:grid-cols-2">
          {[
            ...HEROES.map((h) => [h.label, h.help] as const),
            ["Pickup time", "From asked or passed on, to “Got it”."],
            ["Reopen rate", "Tasks marked done that the requester sent back."],
            ["Blocked time", "From “I'm blocked” to “Unblocked”."],
          ].map(([term, text]) => (
            <div key={term}>
              <dt className="font-semibold">{term}</dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}

export function Analytics() {
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const [hero, setHero] = useState(0);
  const [more, setMore] = useState(false);
  const live = tasks.filter((t) => t.to === "vikram" && isOpen(t) && t.status !== "review").length;

  return (
    <AdminGuard>
      <PageBody>
        <PageHeader
          title="Analytics"
          subtitle="Three numbers that show whether the system is getting better. Click one to see why it moved."
        />
        <section aria-label="Hero metrics" className="grid gap-4 lg:grid-cols-3">
          {HEROES.map((h, i) => (
            <HeroCard
              key={h.key}
              hero={h}
              on={hero === i}
              live={i === 2 ? live : undefined}
              onClick={() => setHero(i)}
            />
          ))}
        </section>
        <section aria-live="polite">
          {hero === 0 && <DoneRightDrill now={now} />}
          {hero === 1 && <TimeLostDrill />}
          {hero === 2 && <FounderDrill now={now} />}
        </section>
        <details
          className="rounded-[18px] border bg-card shadow-xs"
          open={more}
          onToggle={(e) => setMore(e.currentTarget.open)}
        >
          <summary className="cursor-pointer px-4 py-3 font-semibold text-[13px]">
            More analytics
            <span className="ml-2 font-normal text-muted-foreground text-xs">
              Throughput, scorecard, handoff grid, workload, ask your data, definitions
            </span>
          </summary>
          <div className="px-4 pb-4">{more && <MoreAnalytics now={now} />}</div>
        </details>
      </PageBody>
    </AdminGuard>
  );
}
