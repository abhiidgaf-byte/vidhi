import type { Metadata } from "next";

import { PeopleList } from "./_components/people-list";

export const metadata: Metadata = { title: "People · Vidhi" };

export default function Page() {
  return <PeopleList />;
}
