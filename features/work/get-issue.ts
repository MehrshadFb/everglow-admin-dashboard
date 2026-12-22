import "server-only";
import type { Actor } from "@/features/work/access";
import { withWorkDatabase } from "@/features/work/database";
import { requireIssueNumber } from "@/features/work/issue-key";
import { issueDetailsSelect, toIssue } from "@/features/work/issue-shape";
import { WorkError } from "@/features/work/work-error";

/** Everyone who can use the tracker can read every issue. */
export const getIssue = async (_actor: Actor, key: string) => {
  const number = requireIssueNumber(key);
  const issue = await withWorkDatabase((db) => db.issue.findUnique({ where: { number }, select: issueDetailsSelect }));
  if (!issue) throw new WorkError("NOT_FOUND");
  return toIssue(issue);
};
