import type { Metadata } from "next";

import { PersonProfile } from "../_components/person-profile";

export const metadata: Metadata = { title: "Profile · Vidhi" };

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <PersonProfile id={id} />;
}
