"use client";

import { type ReactNode, useEffect, useSyncExternalStore } from "react";

import { useVidhiStore } from "@/stores/vidhi/vidhi-store";

const subscribe = () => () => undefined;

/** Dates in the demo depend on the clock, so nothing renders on the server. */
export function VidhiGate({ children }: Readonly<{ children: ReactNode }>) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const tick = useVidhiStore((s) => s.tick);

  useEffect(() => {
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [tick]);

  if (!mounted) return null;
  return <>{children}</>;
}
