"use client";

import type { ReactNode } from "react";
import { DetailFields } from "@/features/work/detail-fields";
import { EditCard } from "@/features/work/edit-card";
import { choicesFor, type EditableIssue } from "@/features/work/editable-issue";
import type { FormChoices, IssueForm } from "@/features/work/issue-form";
import { useIssueEdit } from "@/features/work/use-issue-edit";

const FIELDS: (keyof IssueForm)[] = [
  "status",
  "priority",
  "typeId",
  "areaId",
  "assigneeId",
  "projectId",
  "labelIds",
  "parent",
  "blockedBy",
];

type IssueDetailsCardProps = {
  issue: EditableIssue;
  choices: FormChoices;
  /** Whose draft it is. */
  memberId: string;
  /** The details as they are shown. */
  children: ReactNode;
};

export const IssueDetailsCard = ({ issue, choices, memberId, children }: IssueDetailsCardProps) => {
  const edit = useIssueEdit({ issue, draftKey: `${memberId}:details:${issue.key}`, fields: FIELDS });

  return (
    <EditCard title="Details" what="Details" edit={edit} view={children}>
      <DetailFields
        withType
        form={edit.form}
        onChange={edit.change}
        choices={choicesFor(edit.newer?.issue ?? issue, choices)}
        refusal={edit.refusal}
      />
    </EditCard>
  );
};
