"use client";

import { Children, isValidElement } from "react";

import Link from "next/link";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

export function PageHeader({ title, subtitle }: Readonly<{ title: string; subtitle: string }>) {
  const openDialog = useVidhiStore((s) => s.openDialog);
  return (
    <div className="sticky top-0 z-20 border-black/8 border-b bg-[#f5f5f7]/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex min-h-[52px] w-full max-w-[1200px] px-6 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h1 className="font-semibold text-[21px] leading-tight">{title}</h1>
          <p className="truncate text-[#6e6e73] text-xs">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="text-[#6e6e73] text-xs">Demo data · no login</span>
          <Link href="/dashboard/book" className="inline-flex min-h-11 items-center text-[#0066cc] hover:underline">
            Book time
          </Link>
          <Button onClick={() => openDialog({ kind: "ask" })} className="px-[18px]">
            <Plus data-icon="inline-start" />
            New ask
          </Button>
        </div>
      </div>
    </div>
  );
}

export function PageBody({ children }: Readonly<{ children: React.ReactNode }>) {
  // The header spans the full width; everything else sits in a centred column.
  const items = Children.toArray(children);
  const header = items.filter((c) => isValidElement(c) && c.type === PageHeader);
  const rest = items.filter((c) => !header.includes(c));
  return (
    <>
      {header}
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-6 pt-8 pb-14">{rest}</div>
    </>
  );
}
