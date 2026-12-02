import { PEOPLE } from "@/data/vidhi-demo";

import type { Person, PersonId } from "./types";

export function getPerson(id: PersonId): Person {
  const p = PEOPLE.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown person: ${id}`);
  return p;
}

export const firstName = (id: PersonId) => getPerson(id).name.split(" ")[0];

export const initials = (id: PersonId) =>
  getPerson(id)
    .name.split(" ")
    .map((w) => w[0])
    .join("");

export const isAdmin = (id: PersonId) => !!getPerson(id).admin;

export function getFounder(): Person {
  const f = PEOPLE.find((p) => p.admin);
  if (!f) throw new Error("No founder in the people list");
  return f;
}
