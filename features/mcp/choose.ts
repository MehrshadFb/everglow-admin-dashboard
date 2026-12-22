import "server-only";
import type { Actor } from "@/features/work/access";
import { type Choices, listChoices } from "@/features/work/choices";

/** A value that isn't one of the choices. The message lists them, so the agent needn't ask again. */
export class NotAChoice extends Error {}

type Named = { id: string; name: string };

const pick = (field: string, choices: Named[], wanted: string) => {
  const found = choices.find(({ name }) => name.toLowerCase() === wanted.trim().toLowerCase());
  if (found) return found.id;
  const names = choices.map(({ name }) => JSON.stringify(name)).join(", ");
  throw new NotAChoice(`There is no such ${field}. Choose from: ${names || "nothing, there is none yet"}.`);
};

export const NONE = "none";
export const ME = "me";

/** Turns the names an agent uses into the ids the tracker wants. Models copy names well and ids badly. */
export const chooser = async (actor: Actor) => {
  const choices: Choices = await listChoices(actor);
  const people = choices.members.map(({ id, handle }) => ({ id, name: handle }));
  const personId = actor.kind === "AGENT" ? actor.actingForId : actor.id;

  const isNone = (name: string) => name.trim().toLowerCase() === NONE;
  return {
    type: (name: string) => pick("type", choices.types, name),
    area: (name: string) => pick("area", choices.areas, name),
    label: (name: string) => pick("label", choices.labels, name),
    project: (name: string) => (isNone(name) ? null : pick("project", choices.projects, name)),
    assignee: (handle: string) => {
      if (isNone(handle)) return null;
      if (handle.trim().toLowerCase() === ME) return personId;
      return pick("person", people, handle.trim().replace(/^@/, ""));
    },
  };
};
