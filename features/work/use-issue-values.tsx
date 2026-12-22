import type { PickMenuProps } from "@/components/ui/pick-menu";
import { Tag } from "@/components/ui/tag";
import { priorityLabels, statusLabels } from "@/features/work/describe-issue";
import { choicesFor } from "@/features/work/editable-issue";
import type { IssuePriority, IssueStatus } from "@/features/work/generated/enums";
import { useIssueEditor, useIssuePage } from "@/features/work/issue-editor";
import { MemberName, StatusBadge } from "@/features/work/issue-marks";
import {
  assigneeOptions,
  PriorityName,
  priorityOptions,
  statusOptions,
  toOptions,
} from "@/features/work/issue-options";

/** Nothing chosen yet, said as something to do. */
export const Empty = ({ children }: { children: string }) => <span className="text-gray-900">{children}</span>;

/** Puts a value in a list, or takes it out. */
export const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value];

type Value = Omit<PickMenuProps, "className">;
export type SimpleValue = "status" | "priority" | "assignee" | "project" | "type" | "area" | "labels";

/** Each simple value of an issue, ready for a PickMenu: what it is, what else it could be, and how to change it. */
export const useIssueValues = () => {
  const { issue, form, change } = useIssueEditor();
  const { choices, memberId } = useIssuePage();
  const all = choicesFor(issue, choices);
  const nameIn = (rows: { id: string; name: string }[], id: string) => rows.find((row) => row.id === id)?.name ?? "";
  const type = nameIn(all.types, form.typeId);
  const area = nameIn(all.areas, form.areaId);
  const project = nameIn(all.projects, form.projectId);
  const assignee = all.members.find(({ id }) => id === form.assigneeId) ?? null;
  const labels = all.labels.filter(({ id }) => form.labelIds.includes(id));

  const values: Record<SimpleValue, Value> = {
    status: {
      label: "Status",
      value: statusLabels[form.status],
      options: statusOptions,
      chosen: [form.status],
      onPick: (status) => change("status", status as IssueStatus),
      children: <StatusBadge status={form.status} />,
    },
    priority: {
      label: "Priority",
      value: priorityLabels[form.priority],
      options: priorityOptions,
      chosen: [form.priority],
      onPick: (priority) => change("priority", priority as IssuePriority),
      children: <PriorityName priority={form.priority} />,
    },
    assignee: {
      label: "Assignee",
      value: assignee?.name ?? "Assign…",
      options: assigneeOptions(all.members, memberId),
      chosen: [form.assigneeId],
      onPick: (id) => change("assigneeId", id),
      hint: "Search People",
      children: <MemberName member={assignee} none="Assign…" />,
    },
    project: {
      label: "Project",
      value: project || "Set Project",
      options: [{ value: "", label: "No Project" }, ...toOptions(all.projects)],
      chosen: [form.projectId],
      onPick: (id) => change("projectId", id),
      hint: "Search Projects",
      children: project ? <span className="min-w-0 wrap-anywhere">{project}</span> : <Empty>Set Project</Empty>,
    },
    type: {
      label: "Type",
      value: type,
      options: toOptions(all.types),
      chosen: [form.typeId],
      onPick: (id) => change("typeId", id),
      children: <Tag>{type}</Tag>,
    },
    area: {
      label: "Area",
      value: area,
      options: toOptions(all.areas),
      chosen: [form.areaId],
      onPick: (id) => change("areaId", id),
      children: <Tag>{area}</Tag>,
    },
    labels: {
      label: "Labels",
      value: labels.map(({ name }) => name).join(", ") || "Add Label",
      options: toOptions(all.labels),
      chosen: form.labelIds,
      isMultiple: true,
      onPick: (id) => change("labelIds", toggle(form.labelIds, id)),
      children: labels.length ? (
        <span className="flex flex-wrap gap-1">
          {labels.map(({ id, name }) => (
            <Tag key={id}>{name}</Tag>
          ))}
        </span>
      ) : (
        <Empty>Add Label</Empty>
      ),
    },
  };

  return { values, form, assignee, hasLabels: labels.length > 0 };
};
