import type { Metadata } from "next";

import { Overview } from "./_components/overview";

export const metadata: Metadata = { title: "Overview · Vidhi" };

export default function Page() {
  return <Overview />;
}
