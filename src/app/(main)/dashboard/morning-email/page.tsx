import type { Metadata } from "next";

import { MorningEmail } from "./_components/morning-email";

export const metadata: Metadata = { title: "Morning email · Vidhi" };

export default function Page() {
  return <MorningEmail />;
}
