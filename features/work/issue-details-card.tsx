"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Card } from "@/components/ui/card";
import { DetailsList } from "@/components/ui/details-list";
import { PickMenu } from "@/components/ui/pick-menu";
import type { PickListProps } from "@/components/ui/pick-list";
import { Tag } from "@/components/ui/tag";
import { searchIssues } from "@/features/work/actions";
import { countOf, issueHref, priorityLabels, statusLabels } from "@/features/work/describe-issue";
import { choicesFor } from "@/features/work/editable-issue";
import type { IssuePriority, IssueStatus } from "@/features/work/generated/enums";
import { useIssueEditor } from "@/features/work/issue-editor";
import { type FormChoices, joinKeys, readKeys } from "@/features/work/issue-form";
import { IssueKey, MemberName, StatusBadge } from "@/features/work/issue-marks";
import {
  assigneeOptions,
  linkOption,
  PriorityName,
  priorityOptions,
  statusOptions,
  toOptions,
} from "@/features/work/issue-options";
import type { IssueLink } from "@/features/work/issue-shape";

/** Nothing chosen yet, said as something to do. */
const Empty = ({ children }: { children: string }) => <span className="text-gray-900">{children}</span>;

/** The whole value is what someone presses. It reaches a little past the text, so that the text stays in line. */
const Value = (props: Omit<Parameters<typeof PickMenu>[0], "className">) => (
  <PickMenu
    {...props}
    className="-mx-2 flex min-h-9 w-[calc(100%+1rem)] cursor-pointer items-center rounded-control px-2 py-1 text-left -outline-offset-2 hover:bg-gray-100 pointer-coarse:min-h-11 [&:has(+:popover-open)]:bg-gray-100"
  />
);

const Links = ({ issues, withKey = false }: { issues: IssueLink[]; withKey?: boolean }) => (
  <ul className="flex flex-col gap-2.5 pt-0.5 pb-2">
    {issues.map(({ key, title, status }) => (
      <li key={key} className="flex flex-col items-start gap-1">
        <Link href={issueHref(key)} prefetch={false} className="hover:underline">
          {withKey && <IssueKey>{key}</IssueKey>} {title}
        </Link>
        <StatusBadge status={status} />
      </li>
    ))}
  </ul>
);

/** Puts a value in a list, or takes it out. */
const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value];

type IssueDetailsCardProps = {
  choices: FormChoices;
  /** The person who is looking. */
  memberId: string;
  /** Who made it, which never changes. */
  createdBy: ReactNode;
};

/** Each value is a button that shows what else it could be. What is picked is saved at once. */
export const IssueDetailsCard = ({ choices, memberId, createdBy }: IssueDetailsCardProps) => {
  const { issue, form, change } = useIssueEditor();
  // The names of issues that were found here and aren't saved yet.
  const [found, setFound] = useState<IssueLink[]>([]);
  const all = choicesFor(issue, choices);
  const nameIn = (rows: { id: string; name: string }[], id: string) => rows.find((row) => row.id === id)?.name ?? "";
  const assignee = all.members.find(({ id }) => id === form.assigneeId) ?? null;
  const labels = all.labels.filter(({ id }) => form.labelIds.includes(id));

  const known = [...issue.names.blockedBy, ...(issue.names.parent ? [issue.names.parent] : []), ...found];
  const linksOf = (keys: string[]) => keys.flatMap((key) => known.find((link) => link.key === key) ?? []);
  const blockerKeys = readKeys(form.blockedBy);
  const blockers = linksOf(blockerKeys);
  const parent = linksOf([form.parent])[0];

  const find: PickListProps["find"] = async (text) => {
    const issues = await searchIssues(text);
    if (!issues) return null;
    setFound((earlier) => [...issues, ...earlier]);
    return issues.filter(({ key }) => key !== issue.key).map(linkOption);
  };

  const details = [
    {
      label: "Status",
      value: (
        <Value
          label="Status"
          value={statusLabels[form.status]}
          options={statusOptions}
          chosen={[form.status]}
          onPick={(status) => change("status", status as IssueStatus)}
        >
          <StatusBadge status={form.status} />
        </Value>
      ),
    },
    {
      label: "Priority",
      value: (
        <Value
          label="Priority"
          value={priorityLabels[form.priority]}
          options={priorityOptions}
          chosen={[form.priority]}
          onPick={(priority) => change("priority", priority as IssuePriority)}
        >
          <PriorityName priority={form.priority} />
        </Value>
      ),
    },
    {
      label: "Assignee",
      value: (
        <Value
          label="Assignee"
          value={assignee?.name ?? "Assign…"}
          options={assigneeOptions(all.members, memberId)}
          chosen={[form.assigneeId]}
          onPick={(id) => change("assigneeId", id)}
          hint="Search People"
        >
          <MemberName member={assignee} none="Assign…" />
        </Value>
      ),
    },
    {
      label: "Project",
      value: (
        <Value
          label="Project"
          value={nameIn(all.projects, form.projectId) || "Set Project"}
          options={[{ value: "", label: "No Project" }, ...toOptions(all.projects)]}
          chosen={[form.projectId]}
          onPick={(id) => change("projectId", id)}
          hint="Search Projects"
        >
          {form.projectId ? (
            <span className="min-w-0 wrap-anywhere">{nameIn(all.projects, form.projectId)}</span>
          ) : (
            <Empty>Set Project</Empty>
          )}
        </Value>
      ),
    },
    {
      label: "Type",
      value: (
        <Value
          label="Type"
          value={nameIn(all.types, form.typeId)}
          options={toOptions(all.types)}
          chosen={[form.typeId]}
          onPick={(id) => change("typeId", id)}
        >
          <Tag>{nameIn(all.types, form.typeId)}</Tag>
        </Value>
      ),
    },
    {
      label: "Area",
      value: (
        <Value
          label="Area"
          value={nameIn(all.areas, form.areaId)}
          options={toOptions(all.areas)}
          chosen={[form.areaId]}
          onPick={(id) => change("areaId", id)}
        >
          <Tag>{nameIn(all.areas, form.areaId)}</Tag>
        </Value>
      ),
    },
    {
      label: "Labels",
      value: (
        <Value
          label="Labels"
          value={labels.map(({ name }) => name).join(", ") || "Add Label"}
          options={toOptions(all.labels)}
          chosen={form.labelIds}
          isMultiple
          onPick={(id) => change("labelIds", toggle(form.labelIds, id))}
        >
          {labels.length ? (
            <span className="flex flex-wrap gap-1">
              {labels.map(({ id, name }) => (
                <Tag key={id}>{name}</Tag>
              ))}
            </span>
          ) : (
            <Empty>Add Label</Empty>
          )}
        </Value>
      ),
    },
    {
      label: "Part Of",
      value: (
        <>
          <Value
            label="Part Of"
            value={form.parent || "Set Parent"}
            options={[{ value: "", label: "Nothing" }, ...(parent ? [linkOption(parent)] : [])]}
            chosen={[form.parent]}
            onPick={(key) => change("parent", key)}
            find={find}
            hint="Search by Key or Title"
          >
            {form.parent ? <IssueKey>{form.parent}</IssueKey> : <Empty>Set Parent</Empty>}
          </Value>
          {parent && <Links issues={[parent]} />}
        </>
      ),
    },
    {
      label: "Blocked By",
      value: (
        <>
          <Value
            label="Blocked By"
            value={blockerKeys.length ? `${countOf(blockerKeys.length, "issue")}, ${form.blockedBy}` : "Add Blocker"}
            options={blockers.map(linkOption)}
            chosen={blockerKeys}
            isMultiple
            onPick={(key) => change("blockedBy", joinKeys(toggle(blockerKeys, key)))}
            find={find}
            hint="Search by Key or Title"
          >
            {/* Not the issues themselves: they are links, and the button has to stay in its place while some are added. */}
            {blockerKeys.length ? countOf(blockerKeys.length, "issue") : <Empty>Add Blocker</Empty>}
          </Value>
          {blockers.length > 0 && <Links issues={blockers} withKey />}
        </>
      ),
    },
    {
      label: "Created By",
      value: <div className="flex min-h-9 items-center pointer-coarse:min-h-11">{createdBy}</div>,
    },
  ];

  return (
    <Card title="Details">
      <DetailsList asRows details={details} />
    </Card>
  );
};
