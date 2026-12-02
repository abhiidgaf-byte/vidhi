import { cn } from "cn";

export type KpiTone = "red" | "orange" | "green" | "blue" | "purple";

const VALUE_STYLE: Record<KpiTone, string> = {
  red: "text-red-600",
  orange: "text-orange-700",
  green: "text-green-700",
  blue: "text-blue-600",
  purple: "text-violet-600",
};

export function KpiCard({
  label,
  value,
  hint,
  tone,
}: Readonly<{ label: string; value: number | string; hint: string; tone?: KpiTone }>) {
  return (
    <div className="rounded-[18px] bg-[#f5f5f7] p-5">
      <span className="font-medium text-muted-foreground text-[13px]">{label}</span>
      <b
        className={cn(
          "mt-1 block font-semibold text-[32px] leading-tight tracking-tight text-foreground",
          tone && VALUE_STYLE[tone],
        )}
      >
        {value}
      </b>
      <small className="mt-0.5 block text-muted-foreground text-xs">{hint}</small>
    </div>
  );
}

export function KpiRow({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>;
}

export function ColourLegend() {
  const item = (cls: string, label: string) => (
    <span className="flex items-center gap-1.5">
      <i className={cn("size-2.5 rounded-[3px]", cls)} />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-3.5 text-muted-foreground text-xs">
      {item("bg-red-600", "Overdue")}
      {item("bg-orange-600", "Due today")}
      {item("bg-blue-600", "Coming up")}
      {item("bg-green-700", "Done")}
      <span>Sorted by priority, then deadline</span>
    </div>
  );
}

export function Panel({
  title,
  count,
  note,
  actions,
  children,
}: Readonly<{
  title: string;
  count?: number;
  note?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}>) {
  return (
    <section className="overflow-hidden rounded-[18px] border bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b px-5 py-4">
        <h2 className="font-semibold text-[17px]">{title}</h2>
        {count !== undefined && (
          <span className="rounded-full bg-muted px-2 font-semibold text-muted-foreground text-xs">{count}</span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {note && <span className="text-muted-foreground text-xs">{note}</span>}
          {actions}
        </div>
      </header>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="px-4 py-6 text-center text-muted-foreground">{children}</div>;
}
