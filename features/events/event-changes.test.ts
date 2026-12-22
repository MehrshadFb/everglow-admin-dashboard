import { describe, expect, it } from "vitest";
import { coverRemovalOf, restorationOf, reviewEndOf, suspensionOf } from "@/features/events/event-changes";
import { sampleOpenEvent } from "@/testing/sample-event";

const says = ({ consequences }: { consequences: string[] }) => consequences.join(" ");
const review = "2026-12-20T15:00:00.000Z";
const [annika] = sampleOpenEvent().organizers;

const now = Date.parse("2026-12-21T12:00:00.000Z");
const later = "2026-12-28T04:59:59.999Z";
/** The hourly job has closed the gallery and left its photos, as it does during a review or a suspension. */
const closed = {
  galleryState: "CLOSED",
  galleryClosesAt: "2026-12-21T04:59:59.999Z",
  galleryClosedAt: "2026-12-21T05:30:00.000Z",
} as const;
const noPhotos = { members: 14, storageBytes: "0" };

describe("suspensionOf", () => {
  it("says how many people it affects, that the photos are kept, and what a restore gives back", () => {
    const text = says(suspensionOf(sampleOpenEvent()));
    expect(text).toContain("the 28 people in it");
    expect(text).toContain("still closes on Dec 25, 2026, but its photos are kept for as long as it is suspended");
    expect(text).toContain("gives the gallery back the days it lost, rounded up to whole days");
  });

  it("names the review too, and what ending only that does", () => {
    const text = says(suspensionOf(sampleOpenEvent({ underReviewAt: review })));
    expect(text).toContain("the suspension and the review both keep its photos");
    expect(text).toContain("If only the review ends, the suspension still keeps them.");
    expect(text).toContain("Restoring it ends both");
  });

  it("promises no days for a gallery that has closed", () => {
    const text = says(suspensionOf(sampleOpenEvent(closed)));
    expect(text).toContain("doesn’t open the gallery again");
    expect(text).not.toContain("days it lost");
    expect(says(suspensionOf(sampleOpenEvent({ ...closed, usage: noPhotos })))).not.toContain("gallery");
  });

  it("speaks of no closing for a gallery that never closes", () => {
    expect(says(suspensionOf(sampleOpenEvent({ galleryClosesAt: null })))).not.toContain("gallery");
  });

  it("promises nothing when the API is older", () => {
    const older = { galleryClosesAtOnceRestored: undefined };
    const text = says(suspensionOf(sampleOpenEvent(older)));
    expect(text).toContain("its photos may be deleted then");
    expect(text).not.toMatch(/days it lost|are kept/);
    expect(says(suspensionOf(sampleOpenEvent({ ...older, underReviewAt: review })))).toContain(
      "but the review keeps its photos",
    );
    expect(says(suspensionOf(sampleOpenEvent({ ...older, ...closed })))).not.toContain("gallery");
  });
});

describe("restorationOf", () => {
  const restoration = (changes: Parameters<typeof sampleOpenEvent>[0]) =>
    restorationOf(sampleOpenEvent({ suspendedAt: review, ...changes }), now);

  it("says the new closing date of an open gallery", () => {
    const change = restoration({ galleryClosesAtOnceRestored: later });
    expect(says(change)).toContain("Its photos, cover and description are back for the 28 people in it.");
    expect(says(change)).toContain("Restored now, it closes on Dec 27, 2026 instead of Dec 25, 2026.");
    expect(change).toMatchObject({ warnings: [], finalWord: null });
  });

  it("says that a gallery that closed meanwhile opens again, without a warning", () => {
    for (const underReviewAt of [null, review]) {
      const change = restoration({ ...closed, underReviewAt, galleryClosesAtOnceRestored: later });
      expect(says(change)).toContain("Its photos, cover and description are back");
      expect(says(change)).toContain("it opens again and closes on Dec 27, 2026 instead of Dec 20, 2026.");
      expect(change).toMatchObject({ warnings: [], finalWord: null });
      expect(says(change).includes("Its review ends too.")).toBe(underReviewAt !== null);
    }
    const emptied = restoration({ ...closed, galleryClosesAtOnceRestored: later, usage: noPhotos });
    expect(says(emptied)).toContain("It has no photos any more.");
  });

  it("says that nothing changes for a gallery that hasn't opened, and nothing of one that never closes", () => {
    const { galleryClosesAt } = sampleOpenEvent();
    const upcoming = restoration({ galleryState: "UPCOMING", galleryClosesAtOnceRestored: galleryClosesAt });
    expect(says(upcoming)).toContain("Its gallery closes on Dec 25, 2026, as planned.");
    expect(says(restoration({ galleryClosesAt: null }))).not.toContain("gallery");
  });

  it("warns in red and asks for the title when the gallery stays closed", () => {
    const stays = { ...closed, galleryClosesAtOnceRestored: closed.galleryClosesAt };
    const change = restoration(stays);
    expect(change.warnings).toMatchObject([{ tone: "red", text: expect.stringMatching(/^Only the suspension still/) }]);
    expect(change.finalWord).toBe("Lake weekend");
    expect(says(change)).toContain("Its photos aren’t. Its gallery closed on Dec 20, 2026, before the suspension.");
    expect(says(restoration({ ...stays, deactivatedAt: review }))).toContain("because an organizer ended it early");
    expect(restoration({ ...stays, underReviewAt: review }).warnings![0]!.text).toContain(
      "Only the suspension and the review still keep its photos. Restoring the event ends both",
    );
    expect(restoration({ ...stays, usage: noPhotos })).toMatchObject({ warnings: [], finalWord: null });
  });

  it("only warns in general when the API is older", () => {
    const older = { galleryClosesAtOnceRestored: undefined };
    const change = restoration({ ...older, ...closed });
    expect(change.warnings).toMatchObject([{ title: "Photos May Be Deleted" }]);
    expect(change.warnings![0]!.tone).toBeUndefined();
    expect(change.finalWord).toBeNull();
    expect(says(change)).not.toContain("days");
    expect(restoration(older)).toMatchObject({ warnings: [], finalWord: null });
    // Such an API is known to delete what only a review kept.
    const reviewed = restoration({ ...older, ...closed, underReviewAt: review });
    expect(reviewed.warnings![0]!.text).toContain(
      "Only the review still keeps its photos. Restoring the event ends it",
    );
    expect(reviewed.finalWord).toBe("Lake weekend");
  });

  it("warns when nobody can run the event", () => {
    expect(restoration({}).warnings).toEqual([]);
    for (const organizers of [[], [{ ...annika!, suspendedAt: review }]]) {
      expect(restoration({ organizers }).warnings).toMatchObject([{ title: "No Organizer" }]);
    }
  });
});

describe("reviewEndOf", () => {
  it("warns in red and asks for the title when only the review kept the photos", () => {
    const change = reviewEndOf(sampleOpenEvent({ ...closed, underReviewAt: review }));
    expect(change.warnings).toMatchObject([{ tone: "red", text: expect.stringContaining("deleted within an hour") }]);
    expect(change.finalWord).toBe("Lake weekend");
    for (const changes of [closed, { underReviewAt: review }, { ...closed, underReviewAt: review, usage: noPhotos }]) {
      expect(reviewEndOf(sampleOpenEvent(changes))).toMatchObject({ warnings: [], finalWord: null });
    }
  });

  it("promises joining only while the gallery isn't closed", () => {
    expect(says(reviewEndOf(sampleOpenEvent({ ...closed, underReviewAt: review })))).toContain(
      "people still can’t join it or add photos",
    );
    expect(says(reviewEndOf(sampleOpenEvent({ underReviewAt: review })))).toContain("People can join it again");
  });
});

describe("coverRemovalOf", () => {
  it("always asks for a word, and points to the report when there is one", () => {
    expect(coverRemovalOf(sampleOpenEvent())).toMatchObject({ warnings: [], finalWord: "Lake weekend" });
    expect(coverRemovalOf(sampleOpenEvent({ title: "🎉" })).finalWord).toBe("Remove Cover");
    expect(coverRemovalOf(sampleOpenEvent({ openReports: { organizers: 0, platform: 1 } })).warnings).toMatchObject([
      { title: "Check Its Reports" },
    ]);
  });
});
