"use client";

import { cn } from "cn";

import { dur, when } from "@/lib/vidhi/format";
import { getPerson } from "@/lib/vidhi/people";
import { isLate, noReply, STATUS_LABEL } from "@/lib/vidhi/tasks";
import { chainSteps } from "@/lib/vidhi/timeline";
import type { Chain } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

export function HandoffChain({ chain, dark = false }: Readonly<{ chain: Chain; dark?: boolean }>) {
  const tasks = useVidhiStore((s) => s.tasks);
  const now = useVidhiStore((s) => s.now);
  const { rows, total } = chainSteps(chain, tasks, now);

  return (
    <div className={cn("overflow-hidden rounded-[18px]", dark ? "bg-[#1d1d1f] text-white" : "border bg-card")}>
      <div className={cn("flex flex-wrap items-center gap-2 px-5 py-4", !dark && "border-b")}>
        <h3 className="font-semibold text-[17px]">{chain.name}</h3>
        <span className={cn("ml-auto text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>
          Running for {dur(total)}
        </span>
      </div>
      <div className="px-5 pb-5">
        <div className="flex overflow-x-auto py-1">
          {rows.map(({ task, wait, work, worst }, i) => {
            const stuck = isLate(task, now) || noReply(task, now);
            const dot = task.status === "done" ? "bg-green-700" : stuck ? "bg-red-600" : "bg-blue-600";
            const span = wait + work || 1;
            return (
              <div key={task.id} className="relative min-w-42.5 flex-1 pr-3">
                <div className="mb-2.5 flex items-center">
                  <span
                    className={cn(
                      "grid size-5.5 place-items-center rounded-full font-bold text-[11px] text-white",
                      dot,
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className={cn("h-0.5 flex-1", dark ? "bg-[#3a3a3c]" : "bg-border")} />
                </div>
                <b className="block font-semibold text-[13px]">{getPerson(task.to).name}</b>
                <div className={cn("text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>{task.title}</div>
                <div className={cn("text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>
                  {task.status === "done" && task.doneAt ? `Done ${when(task.doneAt, now)}` : STATUS_LABEL[task.status]}
                </div>
                <div
                  className={cn("mt-2 flex h-2 overflow-hidden rounded-full", dark ? "bg-[#3a3a3c]" : "bg-muted")}
                  title={`Waiting ${dur(wait)} · working ${dur(work)}`}
                >
                  <i className="block bg-orange-300" style={{ width: `${(wait / span) * 100}%` }} />
                  <i className="block bg-blue-300" style={{ width: `${(work / span) * 100}%` }} />
                </div>
                <div className={cn("mt-1 text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>
                  Waited {dur(wait)} · worked {dur(work)}
                </div>
                {worst && (
                  <span className="mt-1.5 inline-block rounded-md bg-red-50 px-2 py-0.5 font-semibold text-red-600 text-xs">
                    Most time lost: {dur(wait)} before pickup
                  </span>
                )}
              </div>
            );
          })}
          {chain.next.map(([person, label], j) => (
            <div key={`${person}-${label}`} className="relative min-w-42.5 flex-1 pr-3">
              <div className="mb-2.5 flex items-center">
                <span className="grid size-5.5 place-items-center rounded-full border border-slate-300 border-dashed bg-muted font-bold text-[11px] text-muted-foreground">
                  {rows.length + j + 1}
                </span>
                <span className={cn("h-0.5 flex-1", dark ? "bg-[#3a3a3c]" : "bg-border")} />
              </div>
              <b className="block font-semibold text-[13px]">{getPerson(person).name}</b>
              <div className={cn("text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>{label}</div>
              <div className={cn("text-xs", dark ? "text-[#cccccc]" : "text-muted-foreground")}>Not started</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
