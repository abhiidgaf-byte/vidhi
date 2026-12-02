"use client";

import { useState } from "react";

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERF, REOPEN } from "@/data/vidhi-analytics";
import { DEPT_LABEL, PEOPLE } from "@/data/vidhi-demo";
import { getPerson } from "@/lib/vidhi/people";
import { isLate, isOpen } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard, Meter, PersonLink } from "../../_components/vidhi/admin-bits";
import { EmptyNote, Panel } from "../../_components/vidhi/kpi-card";
import { PageBody, PageHeader } from "../../_components/vidhi/page-header";

export function PeopleList() {
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const [q, setQ] = useState("");

  const needle = q.trim().toLowerCase();
  const list = PEOPLE.filter(
    (p) => !needle || `${p.name} ${p.role} ${DEPT_LABEL[p.dept]}`.toLowerCase().includes(needle),
  );

  return (
    <AdminGuard>
      <PageBody>
        <PageHeader title="People" subtitle="Search anyone to see performance, reopen rate and attendance" />
        <Panel
          title="Founder and accounts team"
          count={PEOPLE.length}
          actions={
            <div className="relative w-full sm:w-72">
              <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, role or department"
                aria-label="Search people"
                className="pl-8"
              />
            </div>
          }
        >
          {list.length === 0 ? (
            <EmptyNote>No one matches “{q}”.</EmptyNote>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="px-4">Person</TableHead>
                  <TableHead>Reports to</TableHead>
                  <TableHead className="text-right">On-time rate</TableHead>
                  <TableHead className="text-right">Avg pickup</TableHead>
                  <TableHead className="text-right">Reopen rate</TableHead>
                  <TableHead className="text-right">Open</TableHead>
                  <TableHead className="px-4 text-right">Overdue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((p) => {
                  const mine = tasks.filter((t) => t.to === p.id);
                  const late = mine.filter((t) => isLate(t, now)).length;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="px-4">
                        <PersonLink id={p.id} />
                      </TableCell>
                      <TableCell>{p.mgr ? getPerson(p.mgr).name : "—"}</TableCell>
                      <TableCell>
                        <Meter value={PERF[p.id].onTime} />
                      </TableCell>
                      <TableCell className="text-right">{PERF[p.id].pickup}</TableCell>
                      <TableCell
                        className={REOPEN[p.id] >= 10 ? "text-right font-semibold text-red-600" : "text-right"}
                      >
                        {REOPEN[p.id]}%
                      </TableCell>
                      <TableCell className="text-right">{mine.filter(isOpen).length}</TableCell>
                      <TableCell className={late ? "px-4 text-right font-semibold text-red-600" : "px-4 text-right"}>
                        {late}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Panel>
        <p className="text-muted-foreground text-xs">Performance figures are samples for the demo.</p>
      </PageBody>
    </AdminGuard>
  );
}
