"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dayDiff, when } from "@/lib/vidhi/format";
import { getPerson } from "@/lib/vidhi/people";
import { flagFor, isLate, tone } from "@/lib/vidhi/tasks";
import type { Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { DuePill, PersonAvatar, PriorityBadge, StatusBadge } from "./badges";
import { TaskActionButtons } from "./task-actions";

export type TableMode = "mine" | "team";

export function TaskTableHead({ first }: Readonly<{ first: string }>) {
  return (
    <TableHeader className="max-lg:hidden">
      <TableRow className="bg-muted/40 hover:bg-muted/40">
        <TableHead className="px-4">{first}</TableHead>
        <TableHead>Due</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="px-4 text-right">Actions</TableHead>
      </TableRow>
    </TableHeader>
  );
}

function TitleButton({ task }: Readonly<{ task: Task }>) {
  const openTask = useVidhiStore((s) => s.openTask);
  return (
    <button
      type="button"
      onClick={() => openTask(task.id)}
      className="text-left font-medium hover:text-primary hover:underline"
    >
      {task.title}
    </button>
  );
}

export function TaskRow({ task, mode }: Readonly<{ task: Task; mode: TableMode }>) {
  const now = useVidhiStore((s) => s.now);
  const me = useVidhiStore((s) => s.me);
  const flag = flagFor(task, now);
  const late = isLate(task, now);
  const daysLate = -dayDiff(task.due, now);
  const to = getPerson(task.to);

  return (
    <TableRow className="align-top max-lg:flex max-lg:flex-wrap max-lg:items-start max-lg:gap-x-3 max-lg:gap-y-2 max-lg:px-4 max-lg:py-3">
      <TableCell className="min-w-60 whitespace-normal px-4 py-3 max-lg:basis-full max-lg:p-0">
        <PriorityBadge priority={task.prio} />
        {mode === "mine" ? (
          <div className="mt-1">
            <TitleButton task={task} />
            <div className="mt-0.5 text-muted-foreground text-xs">
              From {task.from === me ? "you" : getPerson(task.from).name}
              {task.chain ? ` · ${task.chain}` : ""}
              {task.rec ? ` · repeats ${task.rec.toLowerCase()}` : ""}
            </div>
          </div>
        ) : (
          <div className="mt-1 flex items-center gap-2.5">
            <PersonAvatar id={task.to} />
            <div>
              <TitleButton task={task} />
              <div className="mt-0.5 text-muted-foreground text-xs">
                {to.name} · {to.role}
                {task.chain ? ` · ${task.chain}` : ""}
              </div>
            </div>
          </div>
        )}
        {task.status === "blocked" && task.reason && (
          <div className="mt-2 rounded-md bg-yellow-50 px-2 py-1.5 text-xs text-yellow-700">
            <b>Blocked:</b> {task.reason}
          </div>
        )}
      </TableCell>
      <TableCell className="py-3 max-lg:p-0">
        <DuePill tone={tone(task, now)}>
          {task.status === "done" && task.doneAt ? `Done ${when(task.doneAt, now)}` : when(task.due, now)}
        </DuePill>
        {late && daysLate > 0 && (
          <span className="mt-1 block whitespace-nowrap text-red-600 text-xs">
            {daysLate} day{daysLate > 1 ? "s" : ""} late
          </span>
        )}
      </TableCell>
      <TableCell className="py-3 max-lg:p-0">
        <StatusBadge status={task.status} />
        {flag && <span className="mt-1 block whitespace-nowrap text-muted-foreground text-xs">{flag}</span>}
      </TableCell>
      <TableCell className="px-4 py-3 max-lg:basis-full max-lg:p-0">
        <TaskActionButtons task={task} className="justify-end max-lg:justify-start" />
      </TableCell>
    </TableRow>
  );
}

export function GroupHeaderRow({
  label,
  count,
  dotClass,
}: Readonly<{ label: string; count: number; dotClass: string }>) {
  return (
    <TableRow className="border-0 hover:bg-transparent max-lg:block">
      <TableCell colSpan={4} className="px-4 pt-3.5 pb-1.5 font-semibold text-xs">
        <span className={`mr-2 inline-block size-2 rounded-full ${dotClass}`} />
        {label}
        <em className="ml-1.5 font-medium text-muted-foreground not-italic">{count}</em>
      </TableCell>
    </TableRow>
  );
}

export function TaskTable({ tasks, mode, first }: Readonly<{ tasks: Task[]; mode: TableMode; first: string }>) {
  return (
    <Table>
      <TaskTableHead first={first} />
      <TableBody>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} mode={mode} />
        ))}
      </TableBody>
    </Table>
  );
}
