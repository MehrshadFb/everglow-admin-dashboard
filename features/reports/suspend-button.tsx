"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Note } from "@/components/ui/note";
import { suspendReportedAccount, suspendReportedEvent } from "@/features/reports/actions";
import { UNCERTAIN } from "@/features/reports/refusals";

type SuspendButtonProps = {
  target: { userId: string } | { eventId: string };
  label: string;
  /** Whose account, or which event. */
  about: string;
  warning?: string;
  /** What the dialog says will happen, a paragraph each. */
  consequences: string[];
  /** What to say once it is done. */
  done: string;
};

export const SuspendButton = ({ target, label, about, warning, consequences, done }: SuspendButtonProps) => {
  const [step, setStep] = useState<"idle" | "asking" | "done">("idle");
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The button that had the focus is gone.
    if (step === "done") result.current?.focus();
  }, [step]);

  // The API doesn't say what is suspended, so this lasts only as long as the page does.
  if (step === "done") {
    return (
      <div ref={result} tabIndex={-1} className="outline-none">
        <Note tone="green" role="status">
          {done}
        </Note>
      </div>
    );
  }

  const suspend = async () => {
    const refusal = await ("userId" in target ? suspendReportedAccount(target) : suspendReportedEvent(target)).catch(
      () => UNCERTAIN,
    );
    if (!refusal) setStep("done");
    return refusal;
  };

  return (
    <>
      <Button isWide onClick={() => setStep("asking")}>
        {label}
      </Button>
      {step === "asking" && (
        <ConfirmDialog
          title={label}
          about={about}
          finalWord={null}
          action={label}
          variant="error"
          onConfirm={suspend}
          onClose={() => setStep((current) => (current === "done" ? current : "idle"))}
        >
          {warning && (
            <Note tone="amber" title="Do This Last">
              {warning}
            </Note>
          )}
          {consequences.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </ConfirmDialog>
      )}
    </>
  );
};
