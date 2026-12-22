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

  it("says that the photos are gone only once they are", () => {
    const event = sampleOpenEvent({ galleryState: "CLOSED", galleryClosedAt: "2026-12-26T05:30:00.000Z" });
    expect(scheduleOf(event).at(-1)?.description).toBe("Its photos were removed, except those an open report needs.");
  });
});
