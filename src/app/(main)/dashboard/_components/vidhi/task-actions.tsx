"use client";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { actionsFor, type TaskAction } from "@/lib/vidhi/tasks";
import type { Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

const LABEL: Record<TaskAction, string> = {
  got: "Got it",
  block: "I'm blocked",
  unblock: "Unblocked",
  done: "Mark done",
  pass: "Pass on",
  confirm: "Confirm done",
  reopen: "Reopen",
  nudge: "Nudge",
};

const PRIMARY: TaskAction[] = ["got", "done"];
const OK_STYLE = "bg-green-700 text-white hover:bg-green-800";

export function TaskActionButtons({
  task,
  size = "sm",
  labels,
  className,
  quiet = false,
}: Readonly<{
  task: Task;
  /** Quiet: one filled button for the main step, plain text for the rest. */
  quiet?: boolean;
  size?: "sm" | "default";
  labels?: Partial<Record<TaskAction, string>>;
  className?: string;
}>) {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const { gotIt, unblock, confirm, nudge, openDialog } = useVidhiStore.getState();
  const actions = actionsFor(task, me, now);

  const run = (a: TaskAction) => {
    switch (a) {
      case "got":
        return gotIt(task.id);
      case "unblock":
        return unblock(task.id);
      case "block":
        return openDialog({ kind: "block", id: task.id });
      case "done":
        return openDialog({ kind: "done", id: task.id });
      case "pass":
        return openDialog({ kind: "ask", prev: task.id });
      case "confirm":
        return confirm(task.id);
      case "reopen":
        return openDialog({ kind: "reopen", id: task.id });
      case "nudge":
        return nudge(task.id);
    }
  };

  if (actions.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {actions.map((a) => (
        <Button
          key={a}
          size={size}
          variant={PRIMARY.includes(a) ? "default" : quiet && a !== "confirm" ? "ghost" : "outline"}
          className={
            a === "confirm"
              ? OK_STYLE
              : PRIMARY.includes(a)
                ? undefined
                : quiet
                  ? "text-[#0066cc] hover:bg-[#f0f6ff] hover:text-[#0066cc]"
                  : "border-[#0066cc] bg-white text-[#0066cc] hover:bg-[#f5f5f7]"
          }
          onClick={() => run(a)}
        >
          {labels?.[a] ?? LABEL[a]}
        </Button>
      ))}
    </div>
  );
}
