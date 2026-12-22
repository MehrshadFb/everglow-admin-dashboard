"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/field";
import { Note } from "@/components/ui/note";
import { isSameWord } from "@/lib/confirm-word";

/** Why an action didn't happen, in words for the person who asked for it. */
export type Refusal = {
  message: string;
  /** "retry" when trying again can help, "reload" when the page shows something that is no longer so. */
  next: "retry" | "reload" | "stop";
};

type ConfirmDialogProps = {
  title: string;
  /** Exactly who or what it happens to: a name and @username, or an event's title. */
  about: string;
  /** What will happen and to whom, how to undo it, and the fields it needs. */
  children: ReactNode;
  /** Verb + Noun: what the button does. */
  action: string;
  variant?: "primary" | "error";
  /**
   * For what can't be undone: the word to type before the button works, from confirmWord(). Null for everything else,
   * or people stop reading it.
   */
  finalWord: string | null;
  /** Does it, with the values of the fields inside. Returns null when it worked, which closes the dialog. */
  onConfirm: (fields: FormData) => Promise<Refusal | null>;
  onClose: () => void;
};

/** The second click of a double click can land on the button of a dialog that the first one opened. */
const DOUBLE_CLICK_MS = 600;

/** Enter in a field would press the button, which someone may not have looked at yet. */
const keepEnterInField = (event: KeyboardEvent<HTMLFormElement>) => {
  if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
};

/** Says what an action will do and does it only on a second click. A refusal stays in the dialog. */
export const ConfirmDialog = ({
  title,
  about,
  children,
  action,
  variant = "primary",
  finalWord,
  onConfirm,
  onClose,
}: ConfirmDialogProps) => {
  const router = useRouter();
  const formId = useId();
  const cancel = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);
  const [typed, setTyped] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const isTyped = finalWord === null || isSameWord(typed, finalWord);

  useLayoutEffect(() => {
    openedAt.current = Date.now();
    // Opening it gave the focus to the first field, if it has one.
    cancel.current?.focus();
  }, []);

  const confirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy || !isTyped || Date.now() - openedAt.current < DOUBLE_CLICK_MS) return;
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
      about={about}
      onClose={onClose}
      isBusy={isBusy}
      step={
        finalWord !== null && (
          <TextField
            label={`Type “${finalWord}” to go on`}
            hint="Capitals, spaces and punctuation don’t matter."
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            disabled={isBusy}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        )
      }
      footer={
        <>
          <Button ref={cancel} size="large" onClick={onClose} disabled={isBusy}>
            {refusal && refusal.next !== "retry" ? "Close" : "Cancel"}
          </Button>
          {refusal?.next === "reload" && (
            <Button size="large" variant="primary" onClick={reload}>
              Reload Page
            </Button>
          )}
          {(!refusal || refusal.next === "retry") && (
            <Button size="large" variant={variant} type="submit" form={formId} disabled={isBusy || !isTyped}>
              {isBusy ? "Working…" : action}
            </Button>
          )}
        </>
      }
    >
      <form
        id={formId}
        onSubmit={confirm}
        onKeyDown={keepEnterInField}
        className="flex flex-col gap-4 text-base text-pretty"
      >
        {children}
        {finalWord !== null && <p>This can’t be undone.</p>}
      </form>
      {refusal && (
        <Note tone="red" role="alert">
          {refusal.message}
        </Note>
      )}
    </Dialog>
  );
};
