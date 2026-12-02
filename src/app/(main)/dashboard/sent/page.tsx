import type { Metadata } from "next";

import { SentAsks } from "./_components/sent-asks";

export const metadata: Metadata = { title: "Asks I've sent · Vidhi" };

export default function Page() {
  return <SentAsks />;
}
