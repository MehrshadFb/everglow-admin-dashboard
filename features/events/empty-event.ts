import type { Warning } from "@/features/changes/consequences";
import { restoredGalleryOf } from "@/features/events/restored-gallery";
import type { EventDetail } from "@/lib/api/events";

/**
 * An event that everyone has left, as when its only organizer deletes their account while a report is open. Everglow's
 * daily job deletes it once no review and no open report keeps it. A suspension doesn't.
 */
export const isEmpty = ({ usage }: EventDetail) => usage.members === 0;

export const hasOpenReports = ({ openReports: { organizers, platform } }: EventDetail) => organizers + platform > 0;

const allOf = ({ usage }: EventDetail) => (usage.storageBytes === "0" ? "the event" : "the event with all its photos");

const lossOf = (text: string): Warning => ({ tone: "red", title: "The Event Is Deleted", text });

const unlessKept = (canJoin: boolean) =>
  canJoin ? "if nobody has joined by then and no open report keeps it" : "if no open report keeps it";

/** For the schedule. */
export const deletionOf = (event: EventDetail) =>
  `Nobody is in it any more. A daily job deletes ${allOf(event)} once no review and no open report keeps it.`;

export const suspensionLossOf = (event: EventDetail): Warning =>
  event.underReviewAt
    ? {
        title: "Nobody Is in It",
        text: `Its review keeps it for as long as that lasts, but a suspension doesn’t. Once no review and no open report keeps it, a daily job deletes ${allOf(event)}.`,
      }
    : lossOf(
        `Nobody is in it any more, and a suspension doesn’t keep it. A daily job deletes ${allOf(event)}, ${unlessKept(false)}.`,
      );

/** Whether people can join it once it is restored. */
export const canJoinRestored = (event: EventDetail, now: number) =>
  event.galleryState !== "CLOSED" || restoredGalleryOf(event, now).state === "CLOSES";

export const restorationLossOf = (event: EventDetail, now: number): Warning =>
  lossOf(
    `Nobody is in it any more. ${
      event.underReviewAt
        ? "Restoring it ends the review that keeps it, and a daily job then deletes"
        : "A suspension doesn’t keep it, and a daily job deletes"
    } ${allOf(event)}, ${unlessKept(canJoinRestored(event, now))}.`,
  );

export const reviewEndLossOf = (event: EventDetail): Warning =>
  hasOpenReports(event)
    ? {
        title: "Nobody Is in It",
        text: `Open reports still keep it. Once the last one closes, a daily job deletes ${allOf(event)}${
          event.galleryState === "CLOSED" ? "" : ", if nobody has joined by then"
        }.`,
      }
    : lossOf(
        `Nobody is in it any more, and only the review keeps it. Without it a daily job deletes ${allOf(event)}, ${unlessKept(event.galleryState !== "CLOSED")}.`,
      );
