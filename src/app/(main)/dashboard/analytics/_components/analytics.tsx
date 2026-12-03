"use client";

import { useState } from "react";

import { cn } from "cn";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import {
  ASK_DATA,
  BY_PERSON_DONE_RIGHT,
  DONE_PER_WEEK,
  DONE_RIGHT,
  FOUNDER_WAIT,
  FOUNDER_WAIT_BY_TYPE,
  HANDOFF_GRID,
  HANDOFF_PEOPLE,
  TARGETS,
  TIME_LOST,
  WAIT_BY_PROCESS,
  WAIT_SPLIT,
  weekLabel,
} from "@/data/vidhi-analytics";
import { PEOPLE } from "@/data/vidhi-demo";
import { dur, when } from "@/lib/vidhi/format";
import { firstName } from "@/lib/vidhi/people";
import { isOpen, tone } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard, Drives, HBar, Legend, Lever, rateColour } from "../../_components/vidhi/admin-bits";
import { DuePill } from "../../_components/vidhi/badges";
import { EmptyNote, Panel } from "../../_components/vidhi/kpi-card";
import { PageBody, PageHeader } from "../../_components/vidhi/page-header";
import { TeamScorecard } from "../../_components/vidhi/team-tracker";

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
          dot={({ cx, cy, index }) =>
            index === series.length - 1 ? (
              <circle key="end" cx={cx} cy={cy} r={4} fill="var(--color-v)" stroke="#fff" strokeWidth={2} />
            ) : (
              <g key={`dot-${index}`} />
            )
          }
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

  const avg = Math.round(DONE_PER_WEEK.reduce((x, y) => x + y, 0) / DONE_PER_WEEK.length);
  const last = bars.length - 1;
  const scale: [string, string][] = [
    ["bg-blue-50", "under 4h"],
    ["bg-blue-200", "4–6h"],
    ["bg-blue-400", "7–10h"],
    ["bg-blue-600", "11–14h"],
    ["bg-blue-900", "15h+"],
  ];

  return (
    <div className="flex flex-col gap-8">
      <p className="max-w-3xl text-[#6e6e73] text-[13px] leading-[1.5]">
        <b className="text-foreground">Why these three numbers.</b> Work moves from asked, to picked up, to done, to
        confirmed. Promises kept is the outcome, waiting time is the delay that makes it slip, and the founder's queue
        is the bottleneck everything runs through. Task counts were left out on purpose: they reward doing more, not
        delivering better.
      </p>

      <Panel title="Team scorecard" note="Last 30 days · people who need attention first · dark tick = target">
        <div className="overflow-x-auto">
          <TeamScorecard />
        </div>
      </Panel>

      <section className="flex flex-col gap-3" aria-labelledby="flow-h">
        <h2 id="flow-h" className="font-semibold text-[20px] tracking-[-0.01em]">
          How work flows
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Tasks completed per week" note={`Average ${avg} a week`}>
            <div className="p-4">
              <ChartContainer config={BAR_CONFIG} className="aspect-auto h-56 w-full">
                <BarChart data={bars} margin={{ top: 22, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-slate-100)" />
                  <XAxis dataKey="week" tickLine={false} axisLine={false} interval={2} fontSize={11} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={28}
                    fontSize={11}
                    domain={[0, 25]}
                    ticks={[0, 10, 20]}
                  />
                  <ReferenceLine
                    y={avg}
                    stroke="var(--color-slate-400)"
                    strokeDasharray="4 4"
                    label={{ value: `Avg ${avg}`, position: "insideTopLeft", fontSize: 11, fill: "#6e6e73" }}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="v" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                    {bars.map((b, i) => (
                      <Cell key={b.week} fill={i === last ? "var(--color-blue-600)" : "var(--color-blue-200)"} />
                    ))}
                    <LabelList
                      dataKey="v"
                      position="top"
                      fontSize={11}
                      fontWeight={600}
                      content={(props) => {
                        const { x, y, width, index, value } = props as {
                          x: number;
                          y: number;
                          width: number;
                          index: number;
                          value: number;
                        };
                        return index === last ? (
                          <text
                            key="lbl"
                            x={x + width / 2}
                            y={y - 6}
                            textAnchor="middle"
                            fontSize={12}
                            fontWeight={600}
                          >
                            {value}
                          </text>
                        ) : null;
                      }}
                    />
                  </Bar>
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted-foreground text-xs">Across: who passed it on. Down: who picked it up.</p>
                <Legend items={scale} />
              </div>
            </div>
          </Panel>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="load-h">
        <h2 id="load-h" className="font-semibold text-[20px] tracking-[-0.01em]">
          Workload and questions
        </h2>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Panel title="Workload right now" note="Open tasks by priority · live">
            <div className="p-4">
              {load.map(({ p, v }) => {
                const total = v[0] + v[1] + v[2];
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-[64px_minmax(0,1fr)_28px] items-center gap-3 py-1.5 text-[13px]"
                  >
                    <span className="font-medium">{firstName(p.id)}</span>
                    <div className="h-4">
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
                    </div>
                    <span className="text-right font-semibold tabular-nums">{total}</span>
                  </div>
                );
              })}
              <div className="mt-3">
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
        </div>
      </section>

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
        <MoreAnalytics now={now} />
      </PageBody>
    </AdminGuard>
  );
}
