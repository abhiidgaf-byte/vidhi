"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";
import {
  CalendarDays,
  ChartColumn,
  Clock,
  LayoutGrid,
  ListChecks,
  type LucideIcon,
  Mail,
  Users,
  Workflow,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { DEPT_LABEL, PEOPLE } from "@/data/vidhi-demo";
import { stuckChains } from "@/lib/vidhi/admin";
import { isAdmin } from "@/lib/vidhi/people";
import { isOpen } from "@/lib/vidhi/tasks";
import type { PersonId } from "@/lib/vidhi/types";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";
import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

interface NavEntry {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Step 2 pages: shown but not clickable yet. */
  soon?: boolean;
  count?: number;
  hot?: boolean;
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { sidebarVariant, sidebarCollapsible, isSynced } = usePreferencesStore(
    useShallow((s) => ({
      sidebarVariant: s.values.sidebar_variant,
      sidebarCollapsible: s.values.sidebar_collapsible,
      isSynced: s.isSynced,
    })),
  );
  const me = useVidhiStore((s) => s.me);
  const tasks = useVidhiStore((s) => s.tasks);
  const chains = useVidhiStore((s) => s.chains);
  const now = useVidhiStore((s) => s.now);
  const setMe = useVidhiStore((s) => s.setMe);
  const reset = useVidhiStore((s) => s.reset);

  const variant = isSynced ? sidebarVariant : props.variant;
  const collapsible = isSynced ? sidebarCollapsible : props.collapsible;

  const openToMe = tasks.filter((t) => t.to === me && isOpen(t)).length;
  const toConfirm = tasks.filter((t) => t.from === me && t.status === "review").length;

  const stuckCount = stuckChains(chains, tasks, now).length;

  const admin: NavEntry[] = [
    { title: "Overview", url: "/dashboard/overview", icon: LayoutGrid },
    { title: "Analytics", url: "/dashboard/analytics", icon: ChartColumn },
    { title: "Handoffs", url: "/dashboard/handoffs", icon: Workflow, count: stuckCount, hot: true },
    { title: "People", url: "/dashboard/people", icon: Users },
  ];
  const work: NavEntry[] = [
    { title: "My tasks", url: "/dashboard/tasks", icon: ListChecks, count: openToMe },
    { title: "Asks I've sent", url: "/dashboard/sent", icon: Clock, count: toConfirm, hot: true },
    { title: "Book time", url: "/dashboard/book", icon: CalendarDays },
    { title: "Morning email", url: "/dashboard/morning-email", icon: Mail },
  ];

  const renderGroup = (label: string, items: NavEntry[]) => (
    <SidebarGroup>
      <SidebarGroupLabel className="font-semibold text-[11px] uppercase tracking-wide">{label}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.url}>
            {item.soon ? (
              <SidebarMenuButton aria-disabled="true" tooltip={`${item.title} (coming in step 2)`}>
                <item.icon />
                <span>{item.title}</span>
                <span className="ml-auto rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground uppercase">
                  Soon
                </span>
              </SidebarMenuButton>
            ) : (
              <>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.url || pathname.startsWith(`${item.url}/`)}
                  tooltip={item.title}
                >
                  <Link prefetch={false} href={item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
                {!!item.count && (
                  <SidebarMenuBadge
                    className={cn(
                      "rounded-full",
                      item.hot ? "bg-red-50 text-red-600" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {item.count}
                  </SidebarMenuBadge>
                )}
              </>
            )}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );

  return (
    <Sidebar {...props} variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-2 py-1">
          <i className="grid size-7.5 shrink-0 place-items-center rounded-lg bg-slate-900 font-bold text-white not-italic">
            V
          </i>
          <div className="leading-tight group-data-[collapsible=icon]:hidden">
            <b className="block font-semibold text-[15px]">Vidhi</b>
            <small className="text-muted-foreground text-xs">VTPL · Accounts</small>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {isAdmin(me) && renderGroup("Admin", admin)}
        {renderGroup("My work", work)}
      </SidebarContent>
      <SidebarFooter className="gap-2 group-data-[collapsible=icon]:hidden">
        <Label htmlFor="viewing-as" className="px-1 font-normal text-muted-foreground text-xs">
          Viewing as (demo)
        </Label>
        <NativeSelect id="viewing-as" className="w-full" value={me} onChange={(e) => setMe(e.target.value as PersonId)}>
          {(["Management", "Accounts"] as const).map((dept) => (
            <NativeSelectOptGroup key={dept} label={DEPT_LABEL[dept]}>
              {PEOPLE.filter((p) => p.dept === dept).map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name} · {p.role}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
        <button
          type="button"
          onClick={reset}
          className="px-1 text-left text-muted-foreground text-xs hover:text-foreground"
        >
          Reset demo data
        </button>
      </SidebarFooter>
    </Sidebar>
  );
}
