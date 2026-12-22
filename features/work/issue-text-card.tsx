"use client";

import type { ReactNode } from "react";
import { MarkdownEditor } from "@/components/editor/markdown-editor";
import type { Suggestion } from "@/components/editor/suggest";
import { TextField } from "@/components/ui/field";
import { EditCard } from "@/features/work/edit-card";
import type { EditableIssue } from "@/features/work/editable-issue";
import type { IssueForm } from "@/features/work/issue-form";
import { helpFor } from "@/features/work/refusals";
import { useIssueEdit } from "@/features/work/use-issue-edit";

const FIELDS: (keyof IssueForm)[] = ["title", "description"];

type IssueTextCardProps = {
  issue: EditableIssue;
  people: Suggestion[];
  /** Whose draft it is. */
  memberId: string;
  /** The description as it is shown. */
  children: ReactNode;
};

export const IssueTextCard = ({ issue, people, memberId, children }: IssueTextCardProps) => {
  const edit = useIssueEdit({ issue, draftKey: `${memberId}:text:${issue.key}`, fields: FIELDS });

  return (
    <EditCard title="Description" what="Title and Description" edit={edit} view={children}>
      <TextField
        label="Title"
        required
        maxLength={200}
        value={edit.form.title}
        onChange={({ target }) => edit.change({ title: target.value })}
        error={helpFor(edit.refusal, "title")}
      />
      <MarkdownEditor
        label="Description"
        rows={8}
        maxLength={50_000}
        value={edit.form.description}
        onChange={(description) => edit.change({ description })}
        people={people}
        error={helpFor(edit.refusal, "description")}
      />
    </EditCard>
  );
};
