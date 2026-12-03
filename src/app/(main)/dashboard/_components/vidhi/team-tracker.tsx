"use client";

import Link from "next/link";

import { cn } from "cn";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERF, REOPEN, TARGETS, TREND } from "@/data/vidhi-analytics";
import { PEOPLE } from "@/data/vidhi-demo";
import { isLate, isOpen } from "@/lib/vidhi/tasks";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { PersonAvatar } from "./badges";

const statusFor = (onTime: number) =>
  onTime >= TARGETS.doneRight
    ? { label: "On track", chip: "bg-green-50 text-green-700", bar: "bg-green-600" }
    : onTime >= 70
      ? { label: "Watch", chip: "bg-amber-50 text-amber-700", bar: "bg-amber-500" }
      : { label: "Needs attention", chip: "bg-red-50 text-red-600", bar: "bg-red-600" };

/** Six weekly points with a dot on the latest one. Colour follows the direction. */
function Trend({ points }: Readonly<{ points: number[] }>) {
  const w = 72;
  const h = 22;
  const up = points.at(-1)! >= points[0];
  const lo = Math.min(...points) - 2;
  const hi = Math.max(...points) + 2;
  const xy = points.map((v, i) => [2 + (i * (w - 8)) / (points.length - 1), h - 3 - ((v - lo) / (hi - lo)) * (h - 7)]);
  const end = xy.at(-1) ?? [0, 0];
  const colour = up ? "#15803d" : "#dc2626";
  return (
    <svg width={w} height={h} role="img" aria-label={`On time over 6 weeks: ${points.join("%, ")}%`}>
      <title>{`On time over 6 weeks: ${points.join("%, ")}%`}</title>
      <polyline
        fill="none"
        stroke={colour}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={xy.map((p) => p.join(",")).join(" ")}
      />
      <circle cx={end[0]} cy={end[1]} r="3" fill={colour} stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

/** Compact team scorecard: one row per person, people who need attention first. */
export function TeamScorecard() {
  const now = useVidhiStore((s) => s.now);
  const tasks = useVidhiStore((s) => s.tasks);
  const team = PEOPLE.filter((p) => !p.admin).sort((a, b) => PERF[a.id].onTime - PERF[b.id].onTime);

  return (
    <Table className="min-w-[640px]">
      <TableHeader>
        <TableRow className="bg-muted/40 hover:bg-muted/40">
          <TableHead className="px-4">Person</TableHead>
          <TableHead>On time · target {TARGETS.doneRight}%</TableHead>
          <TableHead className="text-right">Pickup</TableHead>
          <TableHead className="text-right">Reopened</TableHead>
          <TableHead className="text-right">Open</TableHead>
          <TableHead className="text-right">Overdue</TableHead>
          <TableHead className="px-4">6-week trend</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {team.map((p) => {
          const perf = PERF[p.id];
          const st = statusFor(perf.onTime);
          const mine = tasks.filter((t) => t.to === p.id);
          const late = mine.filter((t) => isLate(t, now)).length;
          const trend = TREND[p.id];
          const delta = trend ? trend.at(-1)! - trend[0] : 0;
          return (
            <TableRow key={p.id}>
              <TableCell className="px-4 py-2.5">
                <Link href={`/dashboard/people/${p.id}`} className="group flex items-center gap-2.5">
                  <PersonAvatar id={p.id} />
                  <span className="min-w-0">
                    <span className="block font-medium text-[13px] leading-tight group-hover:text-primary group-hover:underline">
                      {p.name}
                    </span>
                    <span className="block text-[#6e6e73] text-xs">{p.role}</span>
                  </span>
                </Link>
              </TableCell>
              <TableCell className="py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="relative h-2 w-28 rounded-full bg-[#e8e8ed]">
                    <i className={cn("block h-full rounded-full", st.bar)} style={{ width: `${perf.onTime}%` }} />
                    <i
                      aria-hidden
                      className="absolute -top-0.5 h-3 w-0.5 rounded bg-[#1d1d1f]"
                      style={{ left: `${TARGETS.doneRight}%` }}
                    />
                  </div>
                  <span className="w-9 font-semibold text-[13px] tabular-nums">{perf.onTime}%</span>
                  <span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 font-semibold text-[11px]", st.chip)}>
                    {st.label}
                  </span>
                </div>
              </TableCell>
              <TableCell
                className={cn("py-2.5 text-right tabular-nums", perf.pickupHours >= 8 && "font-semibold text-red-600")}
              >
                {perf.pickup}
              </TableCell>
              <TableCell
                className={cn("py-2.5 text-right tabular-nums", REOPEN[p.id] >= 10 && "font-semibold text-red-600")}
              >
                {REOPEN[p.id]}%
              </TableCell>
              <TableCell className="py-2.5 text-right tabular-nums">{mine.filter(isOpen).length}</TableCell>
              <TableCell className={cn("py-2.5 text-right tabular-nums", late > 0 && "font-semibold text-red-600")}>
                {late}
              </TableCell>
              <TableCell className="px-4 py-2.5">
                {trend && (
                  <div className="flex items-center gap-2">
                    <Trend points={trend} />
                    <span className={cn("font-semibold text-xs", delta >= 0 ? "text-green-700" : "text-red-600")}>
                      {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}
                    </span>
                  </div>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
