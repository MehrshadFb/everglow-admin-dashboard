import "server-only";
import type { Prisma } from "@/features/work/generated/client";
import { formatIssueKey } from "@/features/work/issue-key";

const choice = { select: { id: true, name: true } } as const;
export const memberSelect = { select: { id: true, kind: true, name: true, handle: true } } as const;

/** What a row in the list or a card on the board shows. */
export const issueSummarySelect = {
  number: true,
  title: true,
  status: true,
  priority: true,
  updatedAt: true,
  type: choice,
  area: choice,
  project: choice,
  labels: { select: { label: choice }, orderBy: { label: { position: "asc" } } },
  assignee: memberSelect,
} satisfies Prisma.IssueSelect;

/** The rest of the issue's own page. */
export const issueDetailsSelect = {
  ...issueSummarySelect,
  description: true,
  version: true,
  createdAt: true,
  createdBy: memberSelect,
  createdFor: memberSelect,
} satisfies Prisma.IssueSelect;

type SummaryRow = Prisma.IssueGetPayload<{ select: typeof issueSummarySelect }>;

/** Outside this folder an issue is known by its key; its database id stays here. */
export const toIssue = <Row extends SummaryRow>({ number, labels, ...issue }: Row) => ({
  key: formatIssueKey(number),
  labels: labels.map(({ label }) => label),
  ...issue,
});

export type IssueSummary = ReturnType<typeof toIssue<SummaryRow>>;
export type IssueDetails = ReturnType<typeof toIssue<Prisma.IssueGetPayload<{ select: typeof issueDetailsSelect }>>>;
