"use client";

import { useEffect } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "cn";

import { getPerson, isAdmin } from "@/lib/vidhi/people";
import type { PersonId } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { PersonAvatar } from "./badges";

/** Admin pages are for the founder only. Anyone else is sent back to their own tasks. */
export function AdminGuard({ children }: Readonly<{ children: React.ReactNode }>) {
  const me = useVidhiStore((s) => s.me);
  const router = useRouter();
  const allowed = isAdmin(me);
  useEffect(() => {
    if (!allowed) router.replace("/dashboard/tasks");
  }, [allowed, router]);
  return allowed ? children : null;
}

export function PersonLink({ id, showRole = true }: Readonly<{ id: PersonId; showRole?: boolean }>) {
  const p = getPerson(id);
  return (
    <Link href={`/dashboard/people/${id}`} className="group flex items-center gap-2.5 text-left">
      <PersonAvatar id={id} />
      <span>
        <span className="block font-medium group-hover:text-primary group-hover:underline">{p.name}</span>
        {showRole && <span className="block text-muted-foreground text-xs">{p.role}</span>}
      </span>
    </Link>
  );
}

export const rateColour = (v: number) => (v >= 85 ? "bg-green-700" : v >= 70 ? "bg-amber-500" : "bg-red-600");

export function Meter({ value }: Readonly<{ value: number }>) {
  return (
    <div className="ml-auto flex w-36 items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <i className={cn("block h-full", rateColour(value))} style={{ width: `${value}%` }} />
      </div>
      <span className="w-9 text-right font-semibold text-xs">{value}%</span>
    </div>
  );
}

/** One horizontal bar with a label and a value. */
export function HBar({
  label,
  value,
  max,
  className,
  display,
}: Readonly<{ label: string; value: number; max: number; className: string; display: string }>) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)_44px] items-center gap-3 py-1.5 text-[13px] sm:grid-cols-[150px_minmax(0,1fr)_52px]">
      <span className="font-medium">{label}</span>
      <div className="h-3 overflow-hidden rounded-full bg-muted" title={`${label}: ${display}`}>
        <i className={cn("block h-full rounded-full", className)} style={{ width: `${(value / max) * 100}%` }} />
      </div>
      <span className="text-right font-semibold">{display}</span>
    </div>
  );
}

export function Drives({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="rounded-lg bg-muted/50 px-3.5 py-3 text-[13px]">
      <div className="mb-1 font-semibold text-muted-foreground text-xs">What drives it</div>
      {children}
    </div>
  );
}

export function Lever({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-[13px]">
      <div className="mb-1 font-semibold text-primary text-xs">Lever to pull</div>
      <b className="font-semibold">{title}</b>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function Legend({ items }: Readonly<{ items: [string, string][] }>) {
  return (
    <div className="flex flex-wrap gap-3.5 text-muted-foreground text-xs">
      {items.map(([cls, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <i className={cn("size-2.5 rounded-[3px]", cls)} />
          {label}
        </span>
      ))}
    </div>
  );
}
