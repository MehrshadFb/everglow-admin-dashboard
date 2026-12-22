import { describe, expect, it } from "vitest";
import { scheduleOf } from "@/features/events/describe-event";
import type { EventDetail } from "@/lib/api/events";
import { sampleOpenEvent } from "@/testing/sample-event";

const titles = (changes: Partial<EventDetail>) => scheduleOf(sampleOpenEvent(changes)).map(({ title }) => title);

describe("scheduleOf", () => {
  it("speaks of what is to come and what is over", () => {
    expect(titles({ galleryState: "UPCOMING" })).toEqual(["Created", "Gallery opens", "Gallery closes"]);
    expect(titles({ galleryState: "OPEN" })).toEqual(["Created", "Gallery opened", "Gallery closes"]);
    expect(titles({ galleryState: "CLOSED" })).toEqual(["Created", "Gallery opened", "Gallery closed"]);
    expect(titles({ galleryClosesAt: null })).toEqual(["Created", "Gallery opened"]);
  });

  it("knows an event that was closed before it opened", () => {
    const at = "2026-12-11T18:00:00.000Z";
    const event = sampleOpenEvent({ galleryState: "CLOSED", galleryClosesAt: at, deactivatedAt: at });
    expect(scheduleOf(event).map(({ title }) => title)).toEqual(["Created", "Gallery closed"]);
    expect(scheduleOf(event)[1]?.description).toMatch(/^An organizer closed it early\. .* within an hour/);
  });

  const at = "2026-12-26T05:30:00.000Z";
  const none = { members: 28, storageBytes: "0" };
  it.each<[string, Partial<EventDetail>, RegExp]>([
    ["closing soon", {}, /^Photos are removed within an hour/],
    ["closing soon, under review", { underReviewAt: at }, /^The review keeps its photos for as long as it lasts/],
    ["closed, before the hourly job", { galleryState: "CLOSED" }, /^Its photos are deleted within an hour, except/],
    [
      "closed, with photos left",
      { galleryState: "CLOSED", galleryClosedAt: at },
      /^Its photos are deleted within an hour/,
    ],
    [
      "closed, under review",
      { galleryState: "CLOSED", galleryClosedAt: at, underReviewAt: at },
      /^The review keeps its photos\. They are deleted within an hour of it ending/,
    ],
    ["emptied", { galleryState: "CLOSED", galleryClosedAt: at, usage: none }, /^It has no photos any more/],
    [
      "emptied, then under review",
      { galleryState: "CLOSED", galleryClosedAt: at, underReviewAt: at, usage: none },
      /^It has no photos any more/,
    ],
  ])("says what becomes of the photos: %s", (_, changes, text) => {
    expect(scheduleOf(sampleOpenEvent(changes)).at(-1)?.description).toMatch(text);
  });
});
