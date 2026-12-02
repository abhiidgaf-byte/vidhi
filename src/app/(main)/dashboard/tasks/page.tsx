import type { Metadata } from "next";

import { MyTasks } from "./_components/my-tasks";

export const metadata: Metadata = { title: "My tasks · Vidhi" };

export default function Page() {
  return <MyTasks />;
}
