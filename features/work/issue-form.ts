import type { Choices } from "@/features/work/choices";
import type { CreateIssueInput } from "@/features/work/create-issue";
import type { IssuePriority, IssueStatus } from "@/features/work/generated/enums";
import type { IssueDetails } from "@/features/work/issue-shape";

/** An issue as a form holds it: "" is nobody or nothing, and other issues are keys someone can type. */
export type IssueForm = {
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  typeId: string;
  areaId: string;
  projectId: string;
  assigneeId: string;
  labelIds: string[];
  parent: string;
  blockedBy: string;
};

export const emptyForm: IssueForm = {
  title: "",
  description: "",
  status: "BACKLOG",
  priority: "NONE",
  typeId: "",
  areaId: "",
  projectId: "",
  assigneeId: "",
  labelIds: [],
  parent: "",
  blockedBy: "",
};

export const toForm = (issue: IssueDetails): IssueForm => ({
  title: issue.title,
  description: issue.description,
  status: issue.status,
  priority: issue.priority,
  typeId: issue.type.id,
  areaId: issue.area.id,
  projectId: issue.project?.id ?? "",
  assigneeId: issue.assignee?.id ?? "",
  labelIds: issue.labels.map(({ id }) => id),
  parent: issue.parent?.key ?? "",
  blockedBy: issue.blockedBy.map(({ key }) => key).join(", "),
});

const readKeys = (text: string) => text.split(/[\s,;]+/).filter(Boolean);

/** What the tracker takes. Whether the values are allowed is for the tracker to say. */
export const toInput = (form: IssueForm): CreateIssueInput & { description: string } => {
  const { parent, blockedBy, projectId, assigneeId, ...same } = form;
  return {
    ...same,
    projectId: projectId || null,
    assigneeId: assigneeId || null,
    parentKey: parent.trim() || null,
    blockedByKeys: readKeys(blockedBy),
  };
};

/** What the lists of a form offer. */
export type FormChoices = Pick<Choices, "types" | "areas" | "labels" | "projects" | "members">;
