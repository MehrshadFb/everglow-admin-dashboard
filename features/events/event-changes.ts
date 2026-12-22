import { formatEventDay } from "@/features/events/event-day";
import type { EventDetail } from "@/lib/api/events";
import { confirmWord } from "@/lib/confirm-word";
import { formatCount } from "@/lib/format-count";

/** What a dialog says will happen, a paragraph each, and the word it asks for when that can't be undone. */
export type EventChange = { warning?: string; consequences: string[]; finalWord: string | null };

const peopleIn = ({ usage: { members } }: EventDetail) =>
  members === 1 ? "the only person in it" : `the ${formatCount(members)} people in it`;

/**
 * A review keeps the photos of a gallery that closed. Ending it lets Everglow's hourly job delete them. A suspension
 * alone keeps nothing. `galleryClosedAt` says nothing about this: the job sets it during a review too, and leaves the
 * photos.
 */
const losesPhotos = ({ underReviewAt, galleryState, usage }: EventDetail) =>
  underReviewAt !== null && galleryState === "CLOSED" && usage.storageBytes !== "0";

const PHOTO_LOSS =
  "Only the review still keeps its photos. Without it they are deleted within an hour, except those an open report needs.";

export const suspensionOf = (event: EventDetail): EventChange => ({
  consequences: [
    `Its photos, cover and description are hidden from ${peopleIn(event)}, and nobody can join or add to it. They still see its title, marked as suspended.`,
    "Open reports about the event itself close as upheld, except those about an intimate image.",
    ...(event.galleryClosesAt && event.galleryState !== "CLOSED"
      ? [
          `Its gallery still closes on ${formatEventDay(event.galleryClosesAt, event.timezone)}, and its photos are deleted then, except those an open report needs.`,
        ]
      : []),
    "Nobody is notified. You can restore the event here.",
  ],
  finalWord: null,
});

export const restorationOf = (event: EventDetail): EventChange => ({
  warning: event.organizers.some(({ suspendedAt, deletionStartedAt }) => !suspendedAt && !deletionStartedAt)
    ? undefined
    : "Nobody can run this event: it has no organizer whose account works. Lift an organizer’s suspension first if you can.",
  consequences: [
    event.galleryState === "CLOSED"
      ? `Its cover and description are back for ${peopleIn(event)}. Its gallery has closed, so its photos aren’t.`
      : `Its photos, cover and description are back for ${peopleIn(event)}.`,
    ...(event.underReviewAt ? ["Its review ends too."] : []),
    "Open reports about the event itself close as dismissed, except those about an intimate image.",
    ...(losesPhotos(event) ? [PHOTO_LOSS] : []),
    "Nobody is notified. You can suspend the event again.",
  ],
  finalWord: losesPhotos(event) ? confirmWord(event.title, "Restore Event") : null,
});

export const reviewEndOf = (event: EventDetail): EventChange => ({
  consequences: [
    event.galleryState === "CLOSED"
      ? "Its gallery has closed, so people still can’t join it or add photos."
      : `People can join it again, and ${peopleIn(event)} can add photos while its gallery is open.`,
    "Its reports stay as they are. Decide each one separately.",
    ...(losesPhotos(event) ? [PHOTO_LOSS] : []),
    "Nobody is notified. You can’t start a review again from here, but you can suspend the event.",
  ],
  finalWord: losesPhotos(event) ? confirmWord(event.title, "End Review") : null,
});

export const titleEditOf = (event: EventDetail): EventChange => ({
  consequences: [
    `The new title shows for ${peopleIn(event)}. Nobody is notified.`,
    "The old title isn’t kept in the event or the audit log. Copy it first if you may want it back.",
  ],
  finalWord: null,
});

export const coverRemovalOf = (event: EventDetail): EventChange => ({
  warning:
    event.openReports.platform > 0
      ? "If this cover was reported as an intimate image, decide that report instead. That also removes the same picture from other events."
      : undefined,
  consequences: [
    `If the event has a cover, it is deleted for ${peopleIn(event)}. This page isn’t told whether it has one.`,
    "A copy is kept as evidence only when the cover was reported. Open reports stay open.",
    "Nobody is notified. An organizer can add a new cover.",
  ],
  finalWord: confirmWord(event.title, "Remove Cover"),
});
