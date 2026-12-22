"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DetailsList } from "@/components/ui/details-list";
import { TextField } from "@/components/ui/field";
import { ChangeNote } from "@/features/changes/change-note";
import { Consequences } from "@/features/changes/consequences";
import { useChange } from "@/features/changes/use-change";
import { editTitle, removeCover } from "@/features/events/actions";
import type { EventChange } from "@/features/events/event-changes";
import { titleProblem } from "@/features/events/event-title";

type EventContentProps = { eventId: string; title: string; titleEdit: EventChange; coverRemoval: EventChange };

/** The two things of an event's own that moderators can change. */
export const EventContent = ({ eventId, title, titleEdit, coverRemoval }: EventContentProps) => {
  const { asking, note, place, ask, close, finish } = useChange<{ what: "title"; old: string } | { what: "cover" }>();

  return (
    <Card title="Title and Cover" description="Fix the title or cover without taking the event down.">
      {/* Everglow doesn't say whether an event has a cover, so nothing else here shows that it is gone. */}
      <ChangeNote note={note} place={place} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => ask({ what: "title", old: title })}>Edit Title</Button>
        <Button onClick={() => ask({ what: "cover" })}>Remove Cover</Button>
      </div>
      {asking?.what === "title" && (
        <ConfirmDialog
          title="Edit Title"
          about={`“${asking.old}”`}
          finalWord={titleEdit.finalWord}
          action="Edit Title"
          onConfirm={async (fields) => {
            const next = String(fields.get("title")).trim();
            const problem = titleProblem(next, asking.old);
            if (problem) return { message: problem, next: "retry" };
            return finish(editTitle({ eventId, title: next }), `The title is now “${next}”.`);
          }}
          onClose={close}
        >
          <Consequences texts={titleEdit.consequences} />
          <DetailsList details={[{ label: "Old Title", value: asking.old }]} />
          <TextField label="New Title" name="title" defaultValue={asking.old} autoComplete="off" />
        </ConfirmDialog>
      )}
      {asking?.what === "cover" && (
        <ConfirmDialog
          title="Remove Cover"
          about={`“${title}”`}
          finalWord={coverRemoval.finalWord}
          action="Remove Cover"
          variant="error"
          onConfirm={() =>
            finish(removeCover({ eventId }), `“${title}” has no cover now.`, "The event has no cover now.")
          }
          onClose={close}
        >
          <Consequences
            warning={coverRemoval.warning ? { title: "Check Its Reports", text: coverRemoval.warning } : undefined}
            texts={coverRemoval.consequences}
          />
        </ConfirmDialog>
      )}
    </Card>
  );
};
