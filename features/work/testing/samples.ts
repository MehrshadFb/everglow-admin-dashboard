import type { Actor } from "@/features/work/access";
import { type CreateIssueInput, createIssue } from "@/features/work/create-issue";
import { withWorkDatabase } from "@/features/work/database";

type Choice = "issueType" | "area" | "label";

/** The id of a type, area or label the migration made. */
export const idOf = (choice: Choice, name: string) =>
  withWorkDatabase(async (db) => {
    const find = { where: { name }, select: { id: true } };
    if (choice === "issueType") return (await db.issueType.findUniqueOrThrow(find)).id;
    if (choice === "area") return (await db.area.findUniqueOrThrow(find)).id;
    return (await db.label.findUniqueOrThrow(find)).id;
  });

export const addPerson = async (name = "Sam Reyes", handle = "sam.r") => {
  const data = { kind: "PERSON", name, handle, access: "WORK_ONLY" } as const;
  const { id } = await withWorkDatabase((db) => db.member.create({ data }));
  return { kind: "PERSON", id } satisfies Actor;
};

export const addAgent = async (person: Actor, { canWrite = true } = {}) => {
  const data = { kind: "AGENT", name: "Claude", handle: "claude" } as const;
  const { id } = await withWorkDatabase((db) => db.member.create({ data }));
  return { kind: "AGENT", id, actingForId: person.id, canWrite } satisfies Actor;
};

export const addProject = async (name = "Photo saving") =>
  (await withWorkDatabase((db) => db.project.create({ data: { name } }))).id;

/** An issue with everything filled in that has to be. */
export const addIssue = async (actor: Actor, input: Partial<CreateIssueInput> = {}) =>
  createIssue(actor, {
    title: "Save several photos",
    typeId: await idOf("issueType", "Feature"),
    areaId: await idOf("area", "Mobile"),
    ...input,
  });

/** The activity as it is stored, oldest first. */
export const activityOf = (key: string) =>
  withWorkDatabase((db) =>
    db.activity.findMany({
      where: { issue: { number: Number(key.slice("EV-".length)) } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { kind: true, data: true, actorId: true, actingForId: true },
    }),
  );
