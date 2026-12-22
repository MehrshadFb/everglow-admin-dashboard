import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DoneStatus } from "@/components/ui/done-status";
import { EditForm } from "@/features/work/edit-form";
import { EditRefusal } from "@/features/work/newer-version";
import { useFocusOnRefusal } from "@/features/work/use-answer";
import type { useIssueEdit } from "@/features/work/use-issue-edit";

type EditCardProps = {
  title: string;
  /** What the Edit button edits, for a screen reader: there are two on the page. */
  what: string;
  edit: ReturnType<typeof useIssueEdit>;
  /** What the card shows while nobody edits it. */
  view: ReactNode;
  /** The fields of the form. */
  children: ReactNode;
};

/** A card that turns into a form, and back once it is saved. */
export const EditCard = ({ title, what, edit, view, children }: EditCardProps) => {
  const { isOpen, isBusy, refusal, newer, hasDraft } = edit;
  const [isSaved, setIsSaved] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const form = useFocusOnRefusal(refusal);
  const wasOpen = useRef(false);

  // The button and the form take each other's place, and the focus goes along.
  useEffect(() => {
    if (isOpen) form.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
    else if (wasOpen.current) button.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen, form]);

  // Long enough to read. After that it would seem to be about whatever was done last.
  useEffect(() => {
    if (!isSaved) return;
    const timer = setTimeout(() => setIsSaved(false), 6_000);
    return () => clearTimeout(timer);
  }, [isSaved]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaved(false);
    if (await edit.save()) setIsSaved(true);
  };

  const label = hasDraft ? "Continue Editing" : "Edit";

  return (
    <Card
      title={title}
      action={
        <div className="flex items-center gap-3">
          <DoneStatus>{isSaved && (isOpen ? "Saved, without what you typed since" : "Saved")}</DoneStatus>
          {!isOpen && (
            <Button
              ref={button}
              aria-label={`${label} ${what}`}
              onClick={() => {
                setIsSaved(false);
                edit.open();
              }}
            >
              {label}
            </Button>
          )}
        </div>
      }
    >
      {isOpen ? (
        <EditForm
          ref={form}
          about={edit.about}
          className="flex flex-col gap-5"
          isBusy={isBusy}
          hasDraft={hasDraft}
          onSubmit={submit}
          onCancel={edit.close}
        >
          {children}
          <EditRefusal refusal={refusal} newer={newer} />
        </EditForm>
      ) : (
        view
      )}
    </Card>
  );
};
