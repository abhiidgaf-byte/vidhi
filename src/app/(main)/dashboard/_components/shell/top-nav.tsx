"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";

import { DEPT_LABEL, PEOPLE } from "@/data/vidhi-demo";
import { stuckChains } from "@/lib/vidhi/admin";
import { getPerson, isAdmin } from "@/lib/vidhi/people";
import { isOpen } from "@/lib/vidhi/tasks";
import type { PersonId } from "@/lib/vidhi/types";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

interface NavItem {
  title: string;
  url: string;
  count?: number;
}

export function TopNav() {
  const pathname = usePathname();
  const me = useVidhiStore((s) => s.me);
  const tasks = useVidhiStore((s) => s.tasks);
  const chains = useVidhiStore((s) => s.chains);
  const now = useVidhiStore((s) => s.now);
  const setMe = useVidhiStore((s) => s.setMe);
  const reset = useVidhiStore((s) => s.reset);

  const openToMe = tasks.filter((t) => t.to === me && isOpen(t)).length;
  const toConfirm = tasks.filter((t) => t.from === me && t.status === "review").length;
  const stuck = stuckChains(chains, tasks, now).length;

  const admin: NavItem[] = [
    { title: "Overview", url: "/dashboard/overview" },
    { title: "Analytics", url: "/dashboard/analytics" },
    { title: "Handoffs", url: "/dashboard/handoffs", count: stuck },
    { title: "People", url: "/dashboard/people" },
  ];
  const work: NavItem[] = [
    { title: "My tasks", url: "/dashboard/tasks", count: openToMe },
    { title: "Asks I've sent", url: "/dashboard/sent", count: toConfirm },
    { title: "Book time", url: "/dashboard/book" },
    { title: "Morning email", url: "/dashboard/morning-email" },
  ];

  const link = (i: NavItem) => {
    const active = pathname === i.url || pathname.startsWith(`${i.url}/`);
    return (
      <Link
        key={i.url}
        prefetch={false}
        href={i.url}
        aria-current={active ? "page" : undefined}
        className={cn(
          "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-xs transition-colors hover:text-white",
          active ? "font-semibold text-white" : "text-[#d2d2d7]",
        )}
      >
        {i.title}
        {!!i.count && (
          <span className="rounded-full bg-[#ff6961]/20 px-1.5 font-semibold text-[#ff6961] text-[10px]">
            {i.count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav aria-label="Main" className="bg-black text-white">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-0 px-6">
        <span className="py-2 font-semibold text-sm tracking-tight">Vidhi</span>
        <div className="flex flex-1 flex-wrap items-center gap-x-6">
          {isAdmin(me) && (
            <>
              {admin.map(link)}
              <span aria-hidden className="text-[#7c7c80]">
                |
              </span>
            </>
          )}
          {work.map(link)}
        </div>
        <div className="flex items-center gap-3 py-1.5 text-xs">
          <label htmlFor="viewing-as" className="sr-only">
            Viewing as (demo)
          </label>
          <select
            id="viewing-as"
            value={me}
            onChange={(e) => setMe(e.target.value as PersonId)}
            className="max-w-[210px] rounded-full border border-[#3a3a3c] bg-[#1d1d1f] px-3 py-1.5 text-[#d2d2d7] text-xs"
            title={`Viewing as ${getPerson(me).name} (demo)`}
          >
            {(["Management", "Accounts"] as const).map((dept) => (
              <optgroup key={dept} label={DEPT_LABEL[dept]}>
                {PEOPLE.filter((p) => p.dept === dept).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.role}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button type="button" onClick={reset} className="text-[#8e8e93] hover:text-white">
            Reset demo
          </button>
        </div>
      </div>
    </nav>
  );
}
