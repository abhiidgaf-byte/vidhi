"use client";

import { useState } from "react";

import { byPriorityThenDue, isLate, isOpen, noReply } from "@/lib/vidhi/tasks";
import type { Task } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AskRow, Band, CountsStrip, ListCard, PageFooter, PageHero, SegFilter } from "../../_components/vidhi/bands";
import { PageHeader } from "../../_components/vidhi/page-header";

export function SentAsks() {
  const me = useVidhiStore((s) => s.me);
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const [filter, setFilter] = useState("all");

  const mine = tasks.filter((t) => t.from === me && isOpen(t)).sort(byPriorityThenDue);
  const filters: [string, string, (t: Task) => boolean][] = [
    ["all", "All", () => true],
    ["review", "To confirm", (t) => t.status === "review"],
    ["late", "Overdue", (t) => isLate(t, now)],
    ["blocked", "Blocked", (t) => t.status === "blocked"],
    ["sent", "Awaiting reply", (t) => t.status === "sent"],
    ["accepted", "In progress", (t) => t.status === "accepted"],
  ];
  const active = filters.find((f) => f[0] === filter) ?? filters[0];
  const list = mine.filter(active[2]);
  const toConfirm = mine.filter((t) => t.status === "review").length;

  return (
    <>
      <PageHeader title="Asks I've sent" subtitle="" />
      <PageHero
        title={`${mine.length} open ${mine.length === 1 ? "ask" : "asks"}${toConfirm ? `. ${toConfirm === 1 ? "One is" : `${toConfirm} are`} ready for you to confirm.` : "."}`}
        intro="Everything you've asked of your team that isn't done yet. Confirm finished work, or nudge what's slow."
      />
      <CountsStrip
        items={[
          { label: "Open asks · not done yet", value: mine.length },
          { label: "To confirm · they say it's done", value: toConfirm },
          { label: "Overdue · past deadline", value: mine.filter((t) => isLate(t, now)).length, cls: "text-[#c9342a]" },
          {
            label: "No reply 24h+ · Vidhi is chasing",
            value: mine.filter((t) => noReply(t, now)).length,
            cls: "text-[#0066cc]",
          },
        ]}
      />
      <Band bg="white" className="pt-10 pb-14">
        <ListCard
          title="Asks you've sent"
          count={list.length}
          right={
            <SegFilter
              value={filter}
              onChange={setFilter}
              items={filters.map(([key, label, fn]) => ({ key, label, count: mine.filter(fn).length }))}
            />
          }
        >
          {list.length === 0 ? (
            <div className="border-[#f0f0f0] border-t px-5 py-7 text-[#6e6e73]">Nothing here.</div>
          ) : (
            list.map((t) => <AskRow key={t.id} task={t} who="to" />)
          )}
        </ListCard>
      </Band>
      <PageFooter>
        Demo data. Names and amounts are fictional. Only you can confirm or reopen tasks you asked for.
      </PageFooter>
    </>
  );
}
