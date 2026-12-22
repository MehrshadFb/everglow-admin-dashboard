"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DoneStatus } from "@/components/ui/done-status";
import { saveIssue } from "@/features/work/actions";
import { nameIssue } from "@/features/work/describe-issue";
import { RefusalDialog } from "@/features/work/refusal-dialog";
import { useAnswer } from "@/features/work/use-answer";

type CloseButtonProps = { issue: { key: string; title: string; version: number }; isClosed: boolean };

/** The one step most issues end with. The other statuses are under Details. */
export const CloseButton = ({ issue, isClosed }: CloseButtonProps) => {
  const { isBusy, refusal, send, forget } = useAnswer();
  const [done, setDone] = useState<string | null>(null);

  const press = async () => {
    const { key, version } = issue;
    setDone(null);
    const answer = await send(() => saveIssue(key, { version, status: isClosed ? "TODO" : "DONE" }));
    if (answer && !answer.refusal) setDone(isClosed ? "Moved to Todo" : "Marked done");
  };

  return (
    <>
      <DoneStatus>{done}</DoneStatus>
      <Button variant={isClosed ? "secondary" : "primary"} onClick={press} isBusy={isBusy}>
        {isBusy ? "Saving…" : isClosed ? "Reopen Issue" : "Mark Done"}
      </Button>
      {refusal && (
        <RefusalDialog
          title={isClosed ? "Issue Not Reopened" : "Issue Not Marked Done"}
          about={nameIssue(issue)}
          refusal={refusal}
          onClose={forget}
        />
      )}
    </>
  );
};
