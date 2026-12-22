import "server-only";
import type { Actor } from "@/features/work/access";
import type { WorkTransaction } from "@/features/work/database";

/** What each kind of entry holds in its `data` column. A new kind needs no new column. */
export type ActivityEntry = { kind: "CREATED"; data: Record<string, never> };

type ActivityOptions = { actor: Actor; at: Date; issueId: string; entries: ActivityEntry[] };

/** Call it in the transaction that makes the change, so neither is ever saved without the other. */
export const recordActivity = async (tx: WorkTransaction, { actor, at, issueId, entries }: ActivityOptions) => {
  await tx.activity.createMany({
    data: entries.map((entry) => ({ ...entry, issueId, ...madeBy(actor), createdAt: at })),
  });
};

/** Who did it, and for whom when it was an agent. */
export const madeBy = (actor: Actor) => ({
  actorId: actor.id,
  actingForId: actor.kind === "AGENT" ? actor.actingForId : null,
});
