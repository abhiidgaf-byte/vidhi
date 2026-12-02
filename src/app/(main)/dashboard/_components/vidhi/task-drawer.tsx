"use client";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { dur, when } from "@/lib/vidhi/format";
import { getPerson } from "@/lib/vidhi/people";
import { canReassign, isLate, tone } from "@/lib/vidhi/tasks";
import { buildTimeline } from "@/lib/vidhi/timeline";
import type { EventTone } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { DuePill, PriorityBadge, StatusBadge } from "./badges";
import { HandoffChain } from "./handoff-chain";
import { TaskActionButtons } from "./task-actions";

const DOT: Record<EventTone, string> = {
  r: "border-red-600 bg-red-600",
  a: "border-yellow-600 bg-yellow-600",
  b: "border-blue-600 bg-blue-600",
  g: "border-green-700 bg-green-700",
};

function Fact({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <b className="font-medium">{children}</b>
    </>
  );
}

export function TaskDrawer() {
  const id = useVidhiStore((s) => s.openTaskId);
  const tasks = useVidhiStore((s) => s.tasks);
  const chains = useVidhiStore((s) => s.chains);
  const now = useVidhiStore((s) => s.now);
  const log = useVidhiStore((s) => s.events);
  const me = useVidhiStore((s) => s.me);
  const closeTask = useVidhiStore((s) => s.closeTask);
  const openDialog = useVidhiStore((s) => s.openDialog);

  const t = id === null ? undefined : tasks.find((x) => x.id === id);
  const chain = t?.chain ? chains.find((c) => c.id === t.chain) : undefined;
  const late = t ? isLate(t, now) : false;
  const prevStep = t && chain ? tasks.find((x) => x.id === chain.steps[chain.steps.indexOf(t.id) - 1]) : undefined;
  const held = t?.acceptedAt ? (t.submittedAt ?? t.doneAt ?? now).getTime() - t.acceptedAt.getTime() : 0;

  return (
    <Sheet open={!!t} onOpenChange={(open) => !open && closeTask()}>
      <SheetContent className="gap-0 data-[side=right]:sm:max-w-130">
        {t && (
          <>
            <SheetHeader className="gap-2 border-b px-6 py-4 pr-12">
              <div className="flex flex-wrap gap-1.5">
                <PriorityBadge priority={t.prio} />
                <StatusBadge status={t.status} overdue={late} />
                {t.reopen > 0 && (
                  <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-600 text-xs">
                    Reopened {t.reopen}×
                  </span>
                )}
              </div>
              <SheetTitle className="text-[17px] leading-snug">{t.title}</SheetTitle>
              <SheetDescription className="sr-only">Task detail, timings, handoff chain and timeline</SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-[13px]">
                <Fact label="Asked by">
                  {getPerson(t.from).name} · {getPerson(t.from).role}
                </Fact>
                <Fact label="Assigned to">
                  {getPerson(t.to).name} · {getPerson(t.to).role}
                </Fact>
                <Fact label="Deadline">
                  <DuePill tone={tone(t, now)}>{when(t.due, now)}</DuePill>
                </Fact>
                <Fact label="Asked">{when(t.created, now)}</Fact>
                <Fact label="Time to pick up">
                  {t.acceptedAt
                    ? dur(t.acceptedAt.getTime() - t.created.getTime())
                    : `Not yet · ${dur(now.getTime() - t.created.getTime())} and counting`}
                </Fact>
                <Fact label="Time working">{t.acceptedAt ? dur(held) : "—"}</Fact>
                {t.proof && (
                  <Fact label="Proof needed">
                    {t.proof}
                    {t.proofVal && <span className="text-green-700"> · {t.proofVal}</span>}
                  </Fact>
                )}
                {t.rec && <Fact label="Repeats">{t.rec}</Fact>}
              </div>

              {t.status === "blocked" && (
                <div className="rounded-md bg-yellow-50 px-2 py-1.5 text-xs text-yellow-700">
                  <b>Blocked:</b> {t.reason}
                </div>
              )}

              {prevStep && prevStep.status !== "done" && t.status !== "done" && (
                <div className="rounded-md bg-yellow-50 px-2 py-1.5 text-xs text-yellow-700">
                  <b>Previous step reopened:</b> {getPerson(prevStep.to).name} is working on it again.
                </div>
              )}

              {chain && (
                <div>
                  <p className="mb-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                    Handoff chain · {chain.id}
                  </p>
                  <HandoffChain chain={chain} />
                </div>
              )}

              <div>
                <p className="mb-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wide">Timeline</p>
                <ul className="ml-1.5 border-l-2">
                  {buildTimeline(t, chains, log, now).map((e, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: timeline rows are derived and never reordered
                    <li key={i} className="relative pb-3.5 pl-4.5 text-[13px]">
                      <span
                        className={cn(
                          "absolute top-1 -left-1.75 size-3 rounded-full border-2 bg-background",
                          DOT[e.tone],
                        )}
                      />
                      <time className="block text-muted-foreground text-xs">{when(e.at, now)}</time>
                      {e.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t bg-muted/40 px-6 py-3.5">
              {canReassign(t, me) && (
                <Button variant="outline" onClick={() => openDialog({ kind: "reassign", id: t.id })}>
                  Reassign
                </Button>
              )}
              <TaskActionButtons task={t} size="default" />
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
