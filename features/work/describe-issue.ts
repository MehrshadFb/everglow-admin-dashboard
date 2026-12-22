import type { BadgeTone } from "@/components/ui/badge";
import type { IssuePriority, IssueStatus } from "@/features/work/generated/enums";

/** Where the work starts first. The board has its columns in the order of the work instead. */
export const STATUSES_BY_URGENCY = [
  "IN_REVIEW",
  "IN_PROGRESS",
  "TODO",
  "BACKLOG",
  "DONE",
  "CANCELED",
  "DUPLICATE",
] as const satisfies IssueStatus[];

export const statusLabels: Record<IssueStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
  CANCELED: "Canceled",
  DUPLICATE: "Duplicate",
};

export const statusTones: Record<IssueStatus, BadgeTone> = {
  BACKLOG: "gray",
  TODO: "gray",
  IN_PROGRESS: "amber",
  IN_REVIEW: "blue",
  DONE: "green",
  CANCELED: "gray",
  DUPLICATE: "gray",
};

export const priorityLabels: Record<IssuePriority, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  NONE: "No Priority",
};

export const issueHref = (key: string) => `/issues/${key}`;

/** "1 issue", "3 issues". */
export const countOf = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
