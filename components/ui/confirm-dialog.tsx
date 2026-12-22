"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Note } from "@/components/ui/note";

/** Why an action didn't happen, in words for the person who asked for it. */
export type Refusal = {
  message: string;
  /** "retry" when trying again can help, "reload" when the page shows something that is no longer so. */
  next: "retry" | "reload" | "stop";
};

type ConfirmDialogProps = {
  title: string;
  /** What will happen, and the fields it needs. */
  children: ReactNode;
  /** Verb + Noun: what the button does. */
  action: string;
  variant?: "primary" | "error";
  /** Does it, with the values of the fields inside. Returns null when it worked, which closes the dialog. */
  onConfirm: (fields: FormData) => Promise<Refusal | null>;
  onClose: () => void;
};

/** Says what an action will do and does it only on a second click. A refusal stays in the dialog. */
export const ConfirmDialog = ({
  title,
  children,
  action,
  variant = "primary",
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const router = useRouter();
  const formId = useId();
  const [isBusy, setIsBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    const fields = new FormData(event.currentTarget);
    setIsBusy(true);
    setRefusal(null);
    const result = await onConfirm(fields);
    setIsBusy(false);
    if (result) setRefusal(result);
    else onClose();
  };

  const reload = () => {
    router.refresh();
    onClose();
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      isBusy={isBusy}
      footer={
        <>
          <Button size="large" onClick={onClose} disabled={isBusy}>
            {refusal && refusal.next !== "retry" ? "Close" : "Cancel"}
          </Button>
          {refusal?.next === "reload" && (
            <Button size="large" variant="primary" onClick={reload}>
              Reload Page
            </Button>
          )}
          {(!refusal || refusal.next === "retry") && (
            <Button size="large" variant={variant} type="submit" form={formId} disabled={isBusy}>
              {isBusy ? "Working…" : action}
            </Button>
          )}
        </>
      }
    >
      <form id={formId} onSubmit={confirm} className="flex flex-col gap-4 text-base text-pretty">
        {children}
      </form>
      {refusal && (
        <Note tone="red" role="alert">
          {refusal.message}
        </Note>
      )}
    </Dialog>
  );
};
