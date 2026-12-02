import type { Metadata } from "next";

import { Handoffs } from "./_components/handoffs";

export const metadata: Metadata = { title: "Handoffs · Vidhi" };

export default function Page() {
  return <Handoffs />;
}
