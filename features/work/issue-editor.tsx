"use client";

import { createContext, type ReactNode, useContext } from "react";
import { nameIssue } from "@/features/work/describe-issue";
import type { EditableIssue, Field } from "@/features/work/editable-issue";
import { RefusalDialog } from "@/features/work/refusal-dialog";
import { useIssueChanges } from "@/features/work/use-issue-changes";

const fieldLabels: Record<Field, string> = {
  title: "Title",
  description: "Description",
  status: "Status",
  priority: "Priority",
  typeId: "Type",
  areaId: "Area",
  projectId: "Project",
  assigneeId: "Assignee",
  labelIds: "Labels",
  parent: "Parent",
  blockedBy: "Blockers",
};

const Editor = createContext<ReturnType<typeof useIssueChanges> | null>(null);

/** The issue of the IssueEditor around it, and how to change it. */
export const useIssueEditor = () => {
  const editor = useContext(Editor);
  if (!editor) throw new Error("useIssueEditor needs an IssueEditor around it");
  return editor;
};

/**
 * Everything in here that changes this issue does it through one queue, so that two quick changes never refuse each
 * other. Says why a change didn't happen.
 */
export const IssueEditor = ({ issue, children }: { issue: EditableIssue; children: ReactNode }) => {
  const editor = useIssueChanges(issue);
  const { refused, forgetRefused } = editor;

  return (
    <Editor value={editor}>
      {children}
      {refused && (
        <RefusalDialog
          // One closes and the next one opens, with the focus where it belongs.
          key={refused.fields.join()}
          title={`${refused.fields.map((field) => fieldLabels[field]).join(" and ")} Not Changed`}
          about={nameIssue({ key: issue.key, title: editor.issue.form.title })}
          refusal={refused.refusal}
          onClose={forgetRefused}
        />
      )}
    </Editor>
  );
};
