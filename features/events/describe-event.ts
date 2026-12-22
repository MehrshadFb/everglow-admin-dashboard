import type { EventDetail, EventListItem } from "@/lib/api/events";
import { formatCount } from "@/lib/format-count";

type Limited = Pick<EventListItem, "limits" | "usage">;

/** "28 of 30", or "28" without a limit. */
export const formatMembers = (usage: Limited["usage"], limits: Limited["limits"]) =>
  limits.members === null
    ? formatCount(usage.members)
    : `${formatCount(usage.members)} of ${formatCount(limits.members)}`;

export type Moment = { at: string; title: string; description?: string };

type Photos = "SHOWN" | "KEPT_BY_REVIEW" | "BEING_REMOVED" | "GONE";

/**
 * What becomes of an event's photos. Everglow's hourly job removes those of a closed gallery, but a review keeps them
 * all until it ends. Don't read `galleryClosedAt` for this: the job sets it during a review too, and leaves the photos.
 */
export const photosOf = ({ galleryState, underReviewAt, usage }: EventDetail): Photos => {
  if (galleryState !== "CLOSED") return "SHOWN";
  if (usage.storageBytes === "0") return "GONE";
  return underReviewAt ? "KEPT_BY_REVIEW" : "BEING_REMOVED";
};

const removals: Record<Photos, string> = {
  SHOWN: "Photos are removed within an hour. The event stays.",
  KEPT_BY_REVIEW:
    "The review keeps its photos. They are deleted within an hour of it ending, except those an open report needs.",
  BEING_REMOVED: "Its photos are deleted within an hour, except those an open report needs.",
  GONE: "It has no photos any more.",
};

const removalOf = (event: EventDetail) => {
  const photos = photosOf(event);
  return photos === "SHOWN" && event.underReviewAt
    ? "The review keeps its photos for as long as it lasts. The event stays."
    : removals[photos];
};

/** What has happened to an event and what comes next, in order. */
export const scheduleOf = (event: EventDetail): Moment[] => {
  const { createdAt, galleryOpensAt, galleryClosesAt, galleryState, galleryWindowDays, deactivatedAt } = event;
  // An event that was closed before its day came never opened.
  const opened = !deactivatedAt || deactivatedAt > galleryOpensAt;

  return [
    {
      at: createdAt,
      title: "Created",
      description: galleryWindowDays ? `With a ${galleryWindowDays}-day gallery.` : "With a gallery that never closes.",
    },
    ...(opened
      ? [{ at: galleryOpensAt, title: galleryState === "UPCOMING" ? "Gallery opens" : "Gallery opened" }]
      : []),
    ...(galleryClosesAt
      ? [
          {
            at: galleryClosesAt,
            title: galleryState === "CLOSED" ? "Gallery closed" : "Gallery closes",
            description: `${deactivatedAt ? "An organizer closed it early. " : ""}${removalOf(event)}`,
          },
        ]
      : []),
  ];
};
