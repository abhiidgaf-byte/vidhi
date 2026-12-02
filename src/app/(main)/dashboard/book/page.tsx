import type { Metadata } from "next";

import { BookTime } from "./_components/book-time";

export const metadata: Metadata = { title: "Book time · Vidhi" };

export default function Page() {
  return <BookTime />;
}
