import type { Metadata } from "next";

import { Analytics } from "./_components/analytics";

export const metadata: Metadata = { title: "Analytics · Vidhi" };

export default function Page() {
  return <Analytics />;
}
