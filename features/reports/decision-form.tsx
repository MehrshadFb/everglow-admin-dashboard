"use client";

import { useEffect, useRef, useState } from "react";
import { Button, PageLink } from "@/components/ui/button";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { decideReport, suspendReportedEvent } from "@/features/reports/actions";
import { UNCERTAIN } from "@/features/reports/refusals";
import type { Verdict } from "@/features/reports/verdicts";

type DecisionFormProps = {
  reportId: string;
  eventId: string | null;
  verdicts: Verdict[];
  /** How it closed, once it has. */
  closing: string | null;
};

const send = (verdict: Verdict["value"], fields: FormData, { reportId, eventId }: DecisionFormProps) => {
  switch (verdict) {
    case "SUSPEND_EVENT":
      return suspendReportedEvent({ eventId: eventId ?? "" });
    case "REMOVE_MEMBER":
      return decideReport({
        reportId,
        action: verdict,
        photos: fields.get("photos") === "DELETE" ? "DELETE" : "KEEP",
      });
    default:
      return decideReport({ reportId, action: verdict });
  }
};

export const DecisionForm = (props: DecisionFormProps) => {
  const { verdicts, closing } = props;
  const [chosen, setChosen] = useState(verdicts[0]?.value);
  // The verdict itself, not only that the dialog is open: the page updates under it, and a report someone else closed
  // has no verdicts left while the dialog still has to say so.
  const [asking, setAsking] = useState<Verdict | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(closing === null);
  const verdict = verdicts.find(({ value }) => value === chosen) ?? verdicts[0];

  useEffect(() => {
    if (closing === null || asking || !wasOpen.current) return;
    // The button that had the focus went away with the decision.
    wasOpen.current = false;
    result.current?.focus();
  }, [closing, asking]);

  return (
    <>
      {closing === null && verdict ? (
        <div className="flex flex-col gap-5">
          <ChoiceCards label="Verdict" name="verdict" choices={verdicts} value={verdict.value} onChange={setChosen} />
          <Button
            size="large"
            isWide
            variant={verdict.value === "DISMISS" ? "primary" : "error"}
            onClick={() => setAsking(verdict)}
          >
            {verdict.label}
          </Button>
        </div>
      ) : (
        <div ref={result} tabIndex={-1} className="flex flex-col gap-3 outline-none">
          <Note tone="green" title="Report Closed" role="status">
            {closing}
          </Note>
          <PageLink size="large" isWide href="/reports">
            Back to Reports
          </PageLink>
        </div>
      )}
      {asking && (
        <ConfirmDialog
          title={asking.label}
          action={asking.label}
          variant={asking.value === "DISMISS" ? "primary" : "error"}
          // The browser can lose the answer on the way, after the change was made.
          onConfirm={(fields) => send(asking.value, fields, props).catch(() => UNCERTAIN)}
          onClose={() => setAsking(null)}
        >
          {asking.warning && (
            <Note tone="amber" title="Report It First">
              {asking.warning}
            </Note>
          )}
          {asking.consequences.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {asking.otherPhotos && (
            <ChoiceCards
              label="Their Other Photos in This Event"
              isLabelShown
              name="photos"
              defaultValue={asking.otherPhotos}
              choices={[
                {
                  value: "KEEP",
                  label: "Keep Photos",
                  description: "They stay in the event. Open reports on them stay open.",
                },
                {
                  value: "DELETE",
                  label: "Delete Photos",
                  description:
                    "All of them are deleted, and open reports on them close as upheld. This can’t be undone.",
                },
              ]}
            />
          )}
        </ConfirmDialog>
      )}
    </>
  );
};
