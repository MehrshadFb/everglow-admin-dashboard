"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ChangeGroup } from "@/features/changes/change-group";
import { Consequences } from "@/features/changes/consequences";
import { useChange } from "@/features/changes/use-change";
import { endReview, restoreEvent, suspendEvent } from "@/features/events/actions";
import type { EventChange } from "@/features/events/event-changes";

type EventActionsProps = {
  eventId: string;
  title: string;
  isSuspended: boolean;
  isUnderReview: boolean;
  suspension: EventChange;
  restoration: EventChange;
  reviewEnd: EventChange;
  /** The badges the buttons stand next to. */
  children?: ReactNode;
};

/** All in one, because the page changes under the dialog as soon as the event does. */
export const EventActions = ({
  eventId,
  title,
  isSuspended,
  isUnderReview,
  children,
  ...changes
}: EventActionsProps) => {
  // The words as they were when it was asked: the new page has others while the dialog is still there.
  const { asking, place, ask, close, finish } = useChange<{
    what: "suspend" | "restore" | "review";
    change: EventChange;
  }>();

  return (
    <ChangeGroup label="Event Status" place={place} className="flex flex-wrap items-center gap-2">
      {children}
      {isUnderReview && !isSuspended && (
        <Button onClick={() => ask({ what: "review", change: changes.reviewEnd })}>End Review</Button>
      )}
      {isSuspended ? (
        <Button onClick={() => ask({ what: "restore", change: changes.restoration })}>Restore Event</Button>
      ) : (
        <Button variant="error" onClick={() => ask({ what: "suspend", change: changes.suspension })}>
          Suspend Event
        </Button>
      )}
      {asking?.what === "suspend" && (
        <ConfirmDialog
          title="Suspend Event"
          about={`“${title}”`}
          finalWord={asking.change.finalWord}
          action="Suspend Event"
          variant="error"
          onConfirm={() => finish(suspendEvent({ eventId }), `“${title}” is suspended.`)}
          onClose={close}
        >
          <Consequences texts={asking.change.consequences} />
        </ConfirmDialog>
      )}
      {asking?.what === "restore" && (
        <ConfirmDialog
          title="Restore Event"
          about={`“${title}”`}
          finalWord={asking.change.finalWord}
          action="Restore Event"
          variant={asking.change.finalWord ? "error" : "primary"}
          onConfirm={() => finish(restoreEvent({ eventId }), `“${title}” is restored.`)}
          onClose={close}
        >
          <Consequences
            warning={asking.change.warning ? { title: "No Organizer", text: asking.change.warning } : undefined}
            texts={asking.change.consequences}
          />
        </ConfirmDialog>
      )}
      {asking?.what === "review" && (
        <ConfirmDialog
          title="End Review"
          about={`“${title}”`}
          finalWord={asking.change.finalWord}
          action="End Review"
          variant={asking.change.finalWord ? "error" : "primary"}
          onConfirm={() => finish(endReview({ eventId }), `The review of “${title}” is over.`)}
          onClose={close}
        >
          <Consequences texts={asking.change.consequences} />
        </ConfirmDialog>
      )}
    </ChangeGroup>
  );
};
