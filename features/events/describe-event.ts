import type { EventDetail, EventListItem } from "@/lib/api/events";
import { formatCount } from "@/lib/format-count";

type Limited = Pick<EventListItem, "limits" | "usage">;

/** "28 of 30", or "28" without a limit. */
export const formatMembers = (usage: Limited["usage"], limits: Limited["limits"]) =>
  limits.members === null
    ? formatCount(usage.members)
    : `${formatCount(usage.members)} of ${formatCount(limits.members)}`;

export type Moment = { at: string; title: string; description?: string };

const removalOf = ({ galleryState, galleryClosedAt }: EventDetail) =>
  galleryState !== "CLOSED"
    ? "Photos are removed within an hour. The event stays."
    : galleryClosedAt
      ? "Its photos were removed, except those an open report needs."
      : "Its photos will be removed within an hour, except those an open report needs.";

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
