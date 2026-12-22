import "server-only";
import { z } from "zod";
import { type Actor, requireWrite } from "@/features/work/access";
import { madeBy, recordActivity } from "@/features/work/activity";
import { requireChoices } from "@/features/work/choices";
import { inWorkTransaction } from "@/features/work/database";
import { IssuePriority, IssueStatus } from "@/features/work/generated/enums";
import { markdownSchema, parseInput, titleSchema } from "@/features/work/input";
import { requireIssue } from "@/features/work/issue-shape";
import { saveMentions } from "@/features/work/mentions";

/** The values an issue holds, checked one by one. Editing uses the same ones. */
export const issueFields = {
  title: titleSchema,
  description: markdownSchema,
  status: z.enum(IssueStatus),
  priority: z.enum(IssuePriority),
  typeId: z.uuid(),
  areaId: z.uuid(),
  projectId: z.uuid().nullable(),
  assigneeId: z.uuid().nullable(),
  labelIds: z.array(z.uuid()).transform((ids) => [...new Set(ids)]),
};

const createIssueSchema = z.strictObject({
  ...issueFields,
  description: issueFields.description.default(""),
  status: issueFields.status.default("BACKLOG"),
  priority: issueFields.priority.default("NONE"),
  projectId: issueFields.projectId.default(null),
  assigneeId: issueFields.assigneeId.default(null),
  labelIds: issueFields.labelIds.default([]),
});

export type CreateIssueInput = z.input<typeof createIssueSchema>;

export const createIssue = async (actor: Actor, input: CreateIssueInput) => {
  requireWrite(actor);
  const { labelIds, ...values } = parseInput(createIssueSchema, input);

  return inWorkTransaction(async (tx) => {
    await requireChoices(tx, { ...values, labelIds });

    const at = new Date();
    const { actorId, actingForId } = madeBy(actor);
    const { id } = await tx.issue.create({
      data: {
        ...values,
        labels: { create: labelIds.map((labelId) => ({ labelId })) },
        createdById: actorId,
        createdForId: actingForId,
        createdAt: at,
        updatedAt: at,
      },
      select: { id: true },
    });
    await saveMentions(tx, { issueId: id, commentId: null, markdown: values.description });
    await recordActivity(tx, { actor, at, issueId: id, entries: [{ kind: "CREATED", data: {} }] });
    return requireIssue(tx, id);
  });
};
