"use client";

import type { ReactNode } from "react";

import { cn } from "cn";

import { dayDiff, when } from "@/lib/vidhi/format";
import { flagFor, STATUS_LABEL, tone } from "@/lib/vidhi/tasks";
import { getPerson, initials } from "@/lib/vidhi/people";
import type { PersonId, Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { TaskActionButtons } from "./task-actions";

export type Bg = "white" | "parchment";
const BG: Record<Bg, string> = { white: "bg-white", parchment: "bg-[#f5f5f7]" };

/** A full-width band with the content centred at 1200px, as in the approved design. */
export function Band({ bg, className = "", children }: Readonly<{ bg: Bg; className?: string; children: ReactNode }>) {
  return (
    <section className={`${BG[bg]} px-6 ${className}`}>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col">{children}</div>
    </section>
  );
}

/** Page opener: 40px headline and one plain sentence. */
export function PageHero({ title, intro }: Readonly<{ title: string; intro: string }>) {
  return (
    <Band bg="white" className="pt-11 pb-8">
      <div className="flex flex-col gap-2.5">
        <h1 className="font-semibold text-[40px] leading-[1.1] tracking-[-0.03em]">{title}</h1>
        <p className="max-w-[640px] text-[#333333] text-[17px] leading-[1.47]">{intro}</p>
      </div>
    </Band>
  );
}

/** The parchment strip of big numbers. */
export function CountsStrip({ items }: Readonly<{ items: { label: string; value: number | string; cls?: string }[] }>) {
  return (
    <Band bg="parchment" className="py-6">
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="flex flex-col gap-0.5">
            <span className={cn("font-semibold text-[32px] leading-[1.1] tracking-[-0.02em]", i.cls)}>{i.value}</span>
            <span className="text-[#333333] text-[13px]">{i.label}</span>
          </div>
        ))}
      </div>
    </Band>
  );
}

/** Pill filter, as in the design: a grey track with a white selected pill. */
export function SegFilter({
  items,
  value,
  onChange,
}: Readonly<{ items: { key: string; label: string; count: number }[]; value: string; onChange: (k: string) => void }>) {
  return (
    <div role="group" aria-label="Filter" className="inline-flex flex-wrap gap-0.5 rounded-full bg-[#f0f0f0] p-[3px]">
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          aria-pressed={value === i.key}
          onClick={() => onChange(i.key)}
          className={cn(
            "min-h-8 rounded-full px-3 text-xs",
            value === i.key ? "bg-white font-semibold text-[#1d1d1f] ring-1 ring-[#e0e0e0]" : "text-[#333333]",
          )}
        >
          {i.label} {i.count}
        </button>
      ))}
    </div>
  );
}

/** White rounded card that holds a list of rows. */
export function ListCard({
  title,
  count,
  right,
  children,
}: Readonly<{ title: string; count?: number; right?: ReactNode; children: ReactNode }>) {
  return (
    <div className="w-full overflow-hidden rounded-[18px] border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex items-baseline gap-2">
          <h2 className="font-semibold text-[17px]">{title}</h2>
          {count !== undefined && <span className="text-[#6e6e73] text-xs">{count}</span>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

const PRIO = {
  High: "bg-[#fdecea] text-[#b3261e]",
  Medium: "bg-[#fff1e0] text-[#8f4300]",
  Low: "bg-[#f0f0f0] text-[#333333]",
};
const DUE_TEXT = {
  late: "text-[#c9342a]",
  today: "text-[#b25000]",
  soon: "text-[#0066cc]",
  later: "text-[#333333]",
  done: "text-[#1a7f37]",
};

/** One task row in the design's style. `who` picks whether to show the person asked or the asker. */
export function AskRow({ task, who }: Readonly<{ task: Task; who: "to" | "from" }>) {
  const now = useVidhiStore((s) => s.now);
  const me = useVidhiStore((s) => s.me);
  const openTask = useVidhiStore((s) => s.openTask);
  const tn = tone(task, now);
  const days = -dayDiff(task.due, now);
  const flag = flagFor(task, now);
  const pid: PersonId = who === "to" ? task.to : task.from;
  const p = getPerson(pid);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-[#f0f0f0] border-t px-5 py-3.5">
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
        <div>
          <span className={cn("inline-block rounded-full px-2 py-0.5 font-semibold text-[11px]", PRIO[task.prio])}>
            {task.prio}
          </span>
        </div>
        <button
          type="button"
          onClick={() => openTask(task.id)}
          className="self-start text-left font-semibold text-[15px] leading-[1.35] hover:underline"
        >
          {task.title}
        </button>
        <span className="flex items-center gap-2 text-[#6e6e73] text-xs">
          <span className="grid size-6 place-items-center rounded-full bg-[#f0f0f0] font-semibold text-[#1d1d1f] text-[10px]">
            {initials(pid)}
          </span>
          {who === "from" && task.from === me ? "You" : `${who === "from" ? "From " : ""}${p.name} · ${p.role}`}
          {task.chain ? ` · ${task.chain}` : ""}
        </span>
        {task.status === "blocked" && task.reason && (
          <span className="self-start rounded-lg bg-[#f5f5f7] px-2.5 py-1 text-[#333333] text-xs leading-[1.4]">
            Blocked: {task.reason}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-[0_1_190px] flex-col gap-[3px]">
        <span className={cn("font-semibold text-sm", DUE_TEXT[tn])}>
          {task.status === "done" && task.doneAt ? `Done ${when(task.doneAt, now)}` : when(task.due, now)}
        </span>
        <span className="font-semibold text-[#333333] text-xs">{STATUS_LABEL[task.status]}</span>
        <span className="text-[#6e6e73] text-xs">
          {tn === "late" && days > 0 ? `${days} day${days > 1 ? "s" : ""} late${flag ? ` · ${flag}` : ""}` : flag}
        </span>
      </div>
      <div className="flex min-w-[190px] flex-none justify-end">
        <TaskActionButtons task={task} />
      </div>
    </div>
  );
}

export function PageFooter({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <footer className="bg-[#f5f5f7] px-6 py-7">
      <div className="mx-auto w-full max-w-[1200px] text-[#6e6e73] text-xs leading-[1.4]">{children}</div>
    </footer>
  );
}
