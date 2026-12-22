import type { Warning } from "@/features/changes/consequences";
import { hasPhotos, photosOf } from "@/features/events/describe-event";
import { formatEventDay } from "@/features/events/event-day";
import { givesDaysBack, restoredGalleryOf } from "@/features/events/restored-gallery";
import type { EventDetail } from "@/lib/api/events";
import { confirmWord } from "@/lib/confirm-word";
import { formatCount } from "@/lib/format-count";

/** What a dialog says will happen, a paragraph each, and the word it asks for when that can't be undone. */
export type EventChange = { warnings?: Warning[]; consequences: string[]; finalWord: string | null };

const peopleIn = ({ usage: { members } }: EventDetail) =>
  members === 1 ? "the only person in it" : `the ${formatCount(members)} people in it`;

const lossOf = (text: string): Warning => ({ tone: "red", title: "Photos Are Deleted", text });

const REVIEW_LOSS = lossOf(
  "Only the review still keeps its photos. Without it they are deleted within an hour, except those an open report needs.",
);

/** What the suspension itself does to the photos, and what a restore can give back. */
const keepingOf = (event: EventDetail): string[] => {
  const { galleryClosesAt, galleryState, timezone, underReviewAt } = event;
  if (!galleryClosesAt) return [];

  if (galleryState === "CLOSED") {
    return givesDaysBack(event) && hasPhotos(event)
      ? [
          `Its gallery has closed. The suspension ${
            underReviewAt ? "and the review both keep" : "keeps"
          } the photos it still has. Restoring the event ${
            underReviewAt ? "ends both and " : ""
          }doesn’t open the gallery again: they are deleted within an hour then, except those an open report needs.`,
        ]
      : [];
  }

  const closing = `Its gallery still closes on ${formatEventDay(galleryClosesAt, timezone)}`;
  if (!givesDaysBack(event)) {
    return [
      underReviewAt
        ? `${closing}, but the review keeps its photos for as long as it lasts.`
        : `${closing}, and its photos may be deleted then.`,
    ];
  }
  return [
    underReviewAt
      ? `${closing}, but the suspension and the review both keep its photos. If only the review ends, the suspension still keeps them.`
      : `${closing}, but its photos are kept for as long as it is suspended.`,
    `Restoring it ${
      underReviewAt ? "ends both and " : ""
    }gives the gallery back the days it lost, rounded up to whole days. If it closed meanwhile, it opens again.`,
  ];
};

export const suspensionOf = (event: EventDetail): EventChange => ({
  consequences: [
    `Its photos, cover and description are hidden from ${peopleIn(event)}, and nobody can join or add to it. They still see its title, marked as suspended.`,
    "Open reports about the event itself close as upheld, except those about an intimate image.",
    ...keepingOf(event),
    "Nobody is notified. You can restore the event here.",
  ],
  finalWord: null,
});

/** What a restore costs, if anything: the photos of a gallery that doesn't open again. */
const restorationLossOf = (event: EventDetail, now: number): Warning | null => {
  if (event.galleryState !== "CLOSED" || !hasPhotos(event)) return null;
  const { state } = restoredGalleryOf(event, now);
  if (state === "UNKNOWN") {
    return event.underReviewAt
      ? lossOf(
          "Only the review still keeps its photos. Restoring the event ends it, and they are deleted within an hour, except those an open report needs.",
        )
      : {
          title: "Photos May Be Deleted",
          text: "Its gallery has closed, so restoring it can delete its photos for good.",
        };
  }
  if (state !== "STAYS_CLOSED") return null;
  return lossOf(
    event.underReviewAt
      ? "Only the suspension and the review still keep its photos. Restoring the event ends both, and they are deleted within an hour, except those an open report needs."
      : "Only the suspension still keeps its photos. Without it they are deleted within an hour, except those an open report needs.",
  );
};

const galleryAfterRestorationOf = (event: EventDetail, now: number): string[] => {
  const { galleryClosesAt, deactivatedAt, timezone } = event;
  const restored = restoredGalleryOf(event, now);
  const day = (at: string) => formatEventDay(at, timezone);

  if (restored.state === "STAYS_CLOSED") {
    return [
      `Its gallery closed on ${day(restored.closedAt)}, ${
        deactivatedAt ? "because an organizer ended it early" : "before the suspension"
      }. It stays closed and gets no days back.`,
    ];
  }
  if (restored.state !== "CLOSES") return [];
  if (!restored.getsDaysBack || !galleryClosesAt) {
    return [`Its gallery closes on ${day(restored.closesAt)}, as planned.`];
  }
  return [
    `Its gallery gets back the days it lost, rounded up to whole days. Restored now, it ${
      restored.opensAgain ? "opens again and " : ""
    }closes on ${day(restored.closesAt)} instead of ${day(galleryClosesAt)}.`,
  ];
};

const returnOf = (event: EventDetail, now: number) => {
  const showsPhotos =
    event.galleryState !== "CLOSED" || (hasPhotos(event) && restoredGalleryOf(event, now).state === "CLOSES");
  if (showsPhotos) return `Its photos, cover and description are back for ${peopleIn(event)}.`;
  return `Its cover and description are back for ${peopleIn(event)}. ${
    hasPhotos(event) ? "Its photos aren’t." : "It has no photos any more."
  }`;
};

export const restorationOf = (event: EventDetail, now: number): EventChange => {
  const loss = restorationLossOf(event, now);
  const isRunnable = event.organizers.some(({ suspendedAt, deletionStartedAt }) => !suspendedAt && !deletionStartedAt);

  return {
    warnings: [
      ...(loss ? [loss] : []),
      ...(isRunnable
        ? []
        : [
            {
              title: "No Organizer",
              text: "Nobody can run this event: it has no organizer whose account works. Lift an organizer’s suspension first if you can.",
            },
          ]),
    ],
    consequences: [
      returnOf(event, now),
      ...galleryAfterRestorationOf(event, now),
      // The warning names the review already.
      ...(event.underReviewAt && !loss ? ["Its review ends too."] : []),
      "Open reports about the event itself close as dismissed, except those about an intimate image.",
      "Nobody is told that it is back. You can suspend the event again.",
    ],
    finalWord: loss?.tone === "red" ? confirmWord(event.title, "Restore Event") : null,
  };
};

export const reviewEndOf = (event: EventDetail): EventChange => {
  const losesPhotos = photosOf(event) === "KEPT_BY_REVIEW";
  return {
    warnings: losesPhotos ? [REVIEW_LOSS] : [],
    consequences: [
      event.galleryState === "CLOSED"
        ? "Its gallery has closed, so people still can’t join it or add photos."
        : `People can join it again, and ${peopleIn(event)} can add photos while its gallery is open.`,
      "Its reports stay as they are. Decide each one separately.",
      "Nobody is notified. You can’t start a review again from here, but you can suspend the event.",
    ],
    finalWord: losesPhotos ? confirmWord(event.title, "End Review") : null,
  };
};

export const titleEditOf = (event: EventDetail): EventChange => ({
  consequences: [
    `The new title shows for ${peopleIn(event)}. Nobody is notified.`,
    "The old title isn’t kept in the event or the audit log. Copy it first if you may want it back.",
  ],
  finalWord: null,
});

export const coverRemovalOf = (event: EventDetail): EventChange => ({
  warnings:
    event.openReports.platform > 0
      ? [
          {
            title: "Check Its Reports",
            text: "If this cover was reported as an intimate image, decide that report instead. That also removes the same picture from other events.",
          },
        ]
      : [],
  consequences: [
    `If the event has a cover, it is deleted for ${peopleIn(event)}. This page isn’t told whether it has one.`,
    "A copy is kept as evidence only when the cover was reported. Open reports stay open.",
    "Nobody is notified. An organizer can add a new cover.",
  ],
  finalWord: confirmWord(event.title, "Remove Cover"),
});
