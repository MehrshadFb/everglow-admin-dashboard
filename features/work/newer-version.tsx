import { useId } from "react";
import { Note } from "@/components/ui/note";
import { describeNewer, type EditableIssue } from "@/features/work/editable-issue";
import type { IssueForm } from "@/features/work/issue-form";
import type { Refusal } from "@/features/work/refusals";

type EditRefusalProps = {
  refusal: Refusal | null;
  newer: { issue: EditableIssue; changed: (keyof IssueForm)[] } | null;
};

/** Why an edit wasn't saved. When someone else was first, what they changed. */
export const EditRefusal = ({ refusal, newer }: EditRefusalProps) => {
  const id = useId();
  if (!refusal) return null;
  if (!newer) {
    return (
      <Note tone="red" role="alert" title="Not Saved">
        {refusal.message}
      </Note>
    );
  }

  const { issue, changed } = newer;
  return (
    <>
      <Note tone="amber" role="alert" title="Not Saved Yet">
        Someone changed this issue after you opened it. {changed.map((field) => describeNewer(field, issue)).join(" ")}{" "}
        What you changed is still here. Save again to put it in place of theirs.
      </Note>
      {changed.includes("description") && (
        <div className="flex flex-col gap-1.5 text-sm">
          <label htmlFor={id} className="font-medium">
            Their Description
          </label>
          <textarea
            id={id}
            readOnly
            rows={8}
            value={issue.form.description}
            className="block w-full resize-y rounded-table border border-gray-400 bg-background-subtle p-4"
          />
        </div>
      )}
    </>
  );
};
