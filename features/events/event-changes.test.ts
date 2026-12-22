import { describe, expect, it } from "vitest";
import { coverRemovalOf, restorationOf, reviewEndOf, suspensionOf } from "@/features/events/event-changes";
import { sampleOpenEvent } from "@/testing/sample-event";

const says = ({ consequences }: { consequences: string[] }) => consequences.join(" ");
const review = "2026-12-20T15:00:00.000Z";
const [annika] = sampleOpenEvent().organizers;

describe("suspensionOf", () => {
  it("says how many people it affects and that the gallery still closes", () => {
    const text = says(suspensionOf(sampleOpenEvent()));
    expect(text).toContain("the 28 people in it");
    expect(text).toContain("still closes on Dec 25, 2026, and its photos are deleted then");
  });

  it.each([{ galleryClosesAt: null }, { galleryState: "CLOSED" as const }])("says so only when it will", (changes) => {
    expect(says(suspensionOf(sampleOpenEvent(changes)))).not.toContain("still closes");
  });
});

describe("suspending an event under review", () => {
  it("doesn't say that its photos are deleted when the gallery closes", () => {
    const text = says(suspensionOf(sampleOpenEvent({ underReviewAt: review })));
    expect(text).toContain("still closes on Dec 25, 2026, but the review keeps its photos");
    expect(text).not.toContain("deleted then");
  });
});

describe("what loses photos for good", () => {
  it.each([restorationOf, reviewEndOf])("asks for the title when only the review kept them", (changeOf) => {
    // The hourly job has closed the gallery and left its photos, as it does during a review.
    const closed = { galleryState: "CLOSED" as const, underReviewAt: review, galleryClosedAt: review };
    const change = changeOf(sampleOpenEvent(closed));
    expect(says(change)).toContain("deleted within an hour");
    expect(change.finalWord).toBe("Lake weekend");

    for (const changes of [
      { ...closed, underReviewAt: null },
      { ...closed, galleryState: "OPEN" as const },
      { ...closed, usage: { members: 14, storageBytes: "0" } },
    ]) {
      expect(changeOf(sampleOpenEvent(changes)).finalWord).toBeNull();
      expect(says(changeOf(sampleOpenEvent(changes)))).not.toContain("deleted within an hour");
    }
  });
});

describe("what a closed gallery still allows", () => {
  it("promises neither photos nor joining", () => {
    const closed = sampleOpenEvent({ galleryState: "CLOSED", underReviewAt: review });
    expect(says(restorationOf(closed))).toContain("Its gallery has closed, so its photos aren’t.");
    expect(says(reviewEndOf(closed))).toContain("people still can’t join it or add photos");
    expect(says(reviewEndOf(sampleOpenEvent({ underReviewAt: review })))).toContain("People can join it again");
  });
});

describe("restorationOf", () => {
  it("warns when nobody can run the event", () => {
    expect(restorationOf(sampleOpenEvent()).warning).toBeUndefined();
    expect(restorationOf(sampleOpenEvent({ organizers: [] })).warning).toContain("Nobody can run");
    expect(restorationOf(sampleOpenEvent({ organizers: [{ ...annika!, suspendedAt: review }] })).warning).toBeDefined();
  });
});

describe("coverRemovalOf", () => {
  it("always asks for a word, and points to the report when there is one", () => {
    expect(coverRemovalOf(sampleOpenEvent())).toMatchObject({ warning: undefined, finalWord: "Lake weekend" });
    expect(coverRemovalOf(sampleOpenEvent({ title: "🎉" })).finalWord).toBe("Remove Cover");
    expect(coverRemovalOf(sampleOpenEvent({ openReports: { organizers: 0, platform: 1 } })).warning).toBeDefined();
  });
});
