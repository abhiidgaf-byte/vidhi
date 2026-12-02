"use client";

import { type FormEvent, useState } from "react";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { DEPT_LABEL, PEOPLE, PROOF_OPTIONS } from "@/data/vidhi-demo";
import { atDay } from "@/lib/vidhi/calendar";
import { halfHour, TIME_OPTIONS, when, ymd } from "@/lib/vidhi/format";
import { parseAsk } from "@/lib/vidhi/parse-ask";
import { firstName, getPerson } from "@/lib/vidhi/people";
import type { PersonId, Priority, Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { TaskDrawer } from "./task-drawer";

const PRIORITIES: Priority[] = ["High", "Medium", "Low"];

function Field({ label, htmlFor, children }: Readonly<{ label: string; htmlFor?: string; children: React.ReactNode }>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="font-medium text-[13px]">
        {label}
      </Label>
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: Readonly<{ options: readonly T[]; value: T; onChange: (v: T) => void; label: string }>) {
  return (
    <fieldset className="flex flex-wrap gap-1.5" aria-label={label}>
      {options.map((o) => (
        <Button
          key={o}
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={value === o}
          className={cn(value === o && "border-primary bg-blue-50 text-primary hover:bg-blue-50")}
          onClick={() => onChange(o)}
        >
          {o}
        </Button>
      ))}
    </fieldset>
  );
}

/* ---------- New ask / Pass on ---------- */

function AskForm({ to: presetTo, prev }: Readonly<{ to?: PersonId; prev?: Task }>) {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const { newAsk, passOn, closeDialog } = useVidhiStore.getState();

  const defaultDue = atDay(now, 1, 17);
  const others = PEOPLE.filter((p) => p.id !== me);
  const [to, setTo] = useState<PersonId>(presetTo ?? others[0].id);
  const [what, setWhat] = useState("");
  const [prio, setPrio] = useState<Priority>(prev?.prio ?? "Medium");
  const [date, setDate] = useState(ymd(defaultDue));
  const [time, setTime] = useState(halfHour(defaultDue));
  const [proof, setProof] = useState("");
  const [aiText, setAiText] = useState("");
  const [aiResult, setAiResult] = useState("Vidhi picks out the person, task, deadline and priority.");

  const fillIn = () => {
    const s = aiText.trim();
    if (!s) return;
    const r = parseAsk(s, me, now);
    const d = atDay(now, r.dayOffset, r.hour, r.minute);
    if (r.to) setTo(r.to.id);
    setWhat(r.title);
    setDate(ymd(d));
    if (TIME_OPTIONS.includes(halfHour(d))) setTime(halfHour(d));
    setPrio(r.prio);
    setAiResult(
      `Filled in: ${r.to ? r.to.name : "pick a person"} · ${r.title} · ${when(d, now)} · ${r.prio} priority. Check and send.`,
    );
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const [h, m] = time.split(":").map(Number);
    const due = new Date(`${date}T00:00`);
    due.setHours(h, m);
    const input = { title: what.trim(), to, prio, due, proof };
    if (prev) passOn(prev.id, input);
    else newAsk(input);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="text-[17px]">{prev ? "Pass on to the next person" : "New ask"}</DialogTitle>
        <DialogDescription>
          {prev
            ? "Your step is marked done and the clock starts for the next person."
            : "One person, one clear ask, one deadline."}
        </DialogDescription>
      </DialogHeader>

      {!prev && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <Label htmlFor="ask-ai" className="font-medium text-[13px]">
            Type it the way you'd say it · AI
          </Label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id="ask-ai"
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              placeholder="Ask Anil to release the Shree Steel payment by tomorrow 5pm, urgent"
            />
            <Button type="button" onClick={fillIn}>
              Fill in
            </Button>
          </div>
          <p className="mt-1.5 text-muted-foreground text-xs">{aiResult}</p>
        </div>
      )}

      <Field label="Who" htmlFor="ask-to">
        <NativeSelect id="ask-to" className="w-full" value={to} onChange={(e) => setTo(e.target.value as PersonId)}>
          {(["Management", "Accounts"] as const).map((dept) => {
            const list = others.filter((p) => p.dept === dept);
            if (!list.length) return null;
            return (
              <NativeSelectOptGroup key={dept} label={DEPT_LABEL[dept]}>
                {list.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.name} · {p.role}
                  </NativeSelectOption>
                ))}
              </NativeSelectOptGroup>
            );
          })}
        </NativeSelect>
      </Field>

      <Field label="What do you need?" htmlFor="ask-what">
        <Input
          id="ask-what"
          required
          value={what}
          onChange={(e) => setWhat(e.target.value)}
          placeholder="e.g. Release payment to Shree Steel"
        />
      </Field>

      <Field label="Priority">
        <Segmented options={PRIORITIES} value={prio} onChange={setPrio} label="Priority" />
      </Field>

      <Field label="By when">
        <div className="grid grid-cols-2 gap-3">
          <Input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <NativeSelect aria-label="Time" className="w-full" value={time} onChange={(e) => setTime(e.target.value)}>
            {TIME_OPTIONS.map((x) => (
              <NativeSelectOption key={x} value={x}>
                {x}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </Field>

      <Field label="Proof needed to mark done" htmlFor="ask-proof">
        <NativeSelect id="ask-proof" className="w-full" value={proof} onChange={(e) => setProof(e.target.value)}>
          <NativeSelectOption value="">None, my confirmation is enough</NativeSelectOption>
          {PROOF_OPTIONS.map((x) => (
            <NativeSelectOption key={x} value={x}>
              {x}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={closeDialog}>
          Cancel
        </Button>
        <Button type="submit">{prev ? "Pass on" : "Send ask"}</Button>
      </DialogFooter>
    </form>
  );
}

/* ---------- I'm blocked / Reopen (a reason is required) ---------- */

function ReasonForm({
  task,
  heading,
  label,
  placeholder,
  note,
  submitLabel,
  onSubmit,
}: Readonly<{
  task: Task;
  heading: string;
  label: string;
  placeholder: string;
  note?: string;
  submitLabel: string;
  onSubmit: (reason: string) => void;
}>) {
  const closeDialog = useVidhiStore((s) => s.closeDialog);
  const [reason, setReason] = useState("");
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(reason);
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-[17px]">{heading}</DialogTitle>
        <DialogDescription>{task.title}</DialogDescription>
      </DialogHeader>
      <Field label={label} htmlFor="reason">
        <Textarea
          id="reason"
          rows={3}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={placeholder}
        />
      </Field>
      {note && <p className="text-muted-foreground text-xs">{note}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={closeDialog}>
          Cancel
        </Button>
        <Button type="submit">{submitLabel}</Button>
      </DialogFooter>
    </form>
  );
}

/* ---------- Mark done (proof required when the task needs it) ---------- */

function DoneForm({ task }: Readonly<{ task: Task }>) {
  const { markDone, closeDialog } = useVidhiStore.getState();
  const [proof, setProof] = useState("");
  const [note, setNote] = useState("");
  const example = task.proof.includes("UTR")
    ? "UTR 4823XXXXXX"
    : task.proof.includes("Challan")
      ? "Challan 00213"
      : "file name or link";
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        markDone(task.id, proof);
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-[17px]">Mark as done</DialogTitle>
        <DialogDescription>{task.title}</DialogDescription>
      </DialogHeader>
      {task.proof && (
        <Field label={`${task.proof} (required)`} htmlFor="done-proof">
          <Input
            id="done-proof"
            required
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            placeholder={`e.g. ${example}`}
          />
        </Field>
      )}
      <Field label="Note (optional)" htmlFor="done-note">
        <Textarea id="done-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <p className="text-muted-foreground text-xs">
        {getPerson(task.from).name} will be asked to confirm. It only counts as done once they do.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={closeDialog}>
          Cancel
        </Button>
        <Button type="submit">Send for confirmation</Button>
      </DialogFooter>
    </form>
  );
}

/* ---------- Reassign (founder only) ---------- */

function ReassignForm({ task }: Readonly<{ task: Task }>) {
  const { reassign, closeDialog } = useVidhiStore.getState();
  const options = PEOPLE.filter((p) => p.id !== task.to && p.id !== task.from);
  const [to, setTo] = useState<PersonId>(options[0].id);
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        reassign(task.id, to);
      }}
    >
      <DialogHeader>
        <DialogTitle className="text-[17px]">Reassign this ask</DialogTitle>
        <DialogDescription>{task.title}</DialogDescription>
      </DialogHeader>
      <Field label="New owner" htmlFor="reassign-to">
        <NativeSelect
          id="reassign-to"
          className="w-full"
          value={to}
          onChange={(e) => setTo(e.target.value as PersonId)}
        >
          {options.map((p) => (
            <NativeSelectOption key={p.id} value={p.id}>
              {p.name} · {p.role}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <p className="text-muted-foreground text-xs">
        Now with {getPerson(task.to).name}. The history is kept, the deadline stays, and {firstName(to)} starts a fresh
        pickup clock.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={closeDialog}>
          Cancel
        </Button>
        <Button type="submit">Reassign</Button>
      </DialogFooter>
    </form>
  );
}

/* ---------- Mounted once in the dashboard layout ---------- */

export function VidhiOverlays() {
  const dialog = useVidhiStore((s) => s.dialog);
  const tasks = useVidhiStore((s) => s.tasks);
  const closeDialog = useVidhiStore((s) => s.closeDialog);
  const { block, reopen } = useVidhiStore.getState();

  const task = dialog && dialog.kind !== "ask" ? tasks.find((t) => t.id === dialog.id) : undefined;
  const prev =
    dialog?.kind === "ask" && dialog.prev !== undefined ? tasks.find((t) => t.id === dialog.prev) : undefined;

  return (
    <>
      <TaskDrawer />
      <Dialog open={!!dialog} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-130" showCloseButton={false}>
          {dialog?.kind === "ask" && <AskForm to={dialog.to} prev={prev} />}
          {dialog?.kind === "block" && task && (
            <ReasonForm
              task={task}
              heading="What's blocking you?"
              label={`Reason · ${firstName(task.from)} sees this right away`}
              placeholder="e.g. Waiting on the bank statement"
              submitLabel="Mark blocked"
              onSubmit={(r) => block(task.id, r)}
            />
          )}
          {dialog?.kind === "done" && task && <DoneForm task={task} />}
          {dialog?.kind === "reassign" && task && <ReassignForm task={task} />}
          {dialog?.kind === "reopen" && task && (
            <ReasonForm
              task={task}
              heading="Reopen this task"
              label="What's still not done?"
              placeholder="e.g. Two frames still scratched"
              note={`This goes back to ${firstName(task.to)} and counts towards their reopen rate.`}
              submitLabel="Reopen"
              onSubmit={(r) => reopen(task.id, r)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
