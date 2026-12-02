import type { ReactNode } from "react";

import { TopNav } from "./_components/shell/top-nav";
import { VidhiOverlays } from "./_components/vidhi/dialogs";
import { VidhiGate } from "./_components/vidhi/vidhi-gate";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="vidhi-app">
      <VidhiGate>
        <TopNav />
        <main className="min-w-0">{children}</main>
        <VidhiOverlays />
      </VidhiGate>
    </div>
  );
}
