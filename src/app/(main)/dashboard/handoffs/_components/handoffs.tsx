"use client";

import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

import { AdminGuard, Legend } from "../../_components/vidhi/admin-bits";
import { HandoffChain } from "../../_components/vidhi/handoff-chain";
import { PageBody, PageHeader } from "../../_components/vidhi/page-header";

export function Handoffs() {
  const chains = useVidhiStore((s) => s.chains);
  return (
    <AdminGuard>
      <PageBody>
        <PageHeader
          title="Handoffs"
          subtitle="Work that passes from person to person, with the time each step waited and took"
        />
        <section className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <div className="flex max-w-[640px] flex-col gap-2.5">
            <h2 className="font-semibold text-[40px] leading-[1.1] tracking-[-0.03em]">
              Every gap between people, measured.
            </h2>
            <p className="text-[#333333] text-[17px] leading-[1.47]">
              When someone finishes their part, they tap <b>Pass on</b> and pick the next person. Vidhi starts a new
              clock, so a delay is a number, not an argument.
            </p>
          </div>
          <Legend
            items={[
              ["bg-orange-300", "Waiting to be picked up"],
              ["bg-blue-300", "Being worked on"],
            ]}
          />
        </section>
        <section className="flex flex-col gap-5 rounded-[18px] bg-[#f5f5f7] p-5 md:p-6">
          {chains.map((c) => (
            <HandoffChain key={c.id} chain={c} />
          ))}
        </section>
      </PageBody>
    </AdminGuard>
  );
}
