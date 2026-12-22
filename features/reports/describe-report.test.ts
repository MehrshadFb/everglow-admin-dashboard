import { describe, expect, it } from "vitest";
import {
  deadlineOf,
  describeClosing,
  describeEscalations,
  describeTarget,
  reasonTone,
} from "@/features/reports/describe-report";
import { sampleReport } from "@/testing/sample-report";

const ME = "00000000-0000-4000-8000-000000000001";
const { evidence } = sampleReport();

describe("describeTarget", () => {
  it.each([
    [sampleReport(), "Photo by @petra.lund"],
    [sampleReport({ targetType: "MEMBER" }), "Member @petra.lund"],
    [sampleReport({ targetType: "EVENT", reportedUserId: null }), "The event itself"],
    [
      sampleReport({ reportedUserId: null, evidence: { ...evidence!, subjectUsername: null } }),
      "Photo by a deleted account",
    ],
    [sampleReport({ evidence: { ...evidence!, subjectUsername: null } }), "Photo by an account with no username"],
    [sampleReport({ reportedUserId: null, evidence: null }), "Photo by a deleted account"],
  ])("names what was reported, case %#", (report, text) => {
    expect(describeTarget(report)).toBe(text);
  });
});

describe("describeEscalations", () => {
  it("puts the reason with a legal procedure first, and says what is hidden", () => {
    const report = sampleReport({ targetType: "EVENT", escalationReasons: ["TARGET_IS_EVENT", "INTIMATE_IMAGE"] });
    expect(describeEscalations(report)).toEqual([
      "Intimate image: only moderators handle these. The cover is hidden from everyone.",
      "It’s about the event itself, which its organizers can’t judge.",
    ]);
  });

  it("says once that the person organizes the event", () => {
    const escalationReasons = ["TARGET_IS_ORGANIZER" as const, "TARGET_IS_SOLE_ORGANIZER" as const];
    expect(describeEscalations(sampleReport({ escalationReasons }))).toEqual([
      "The person reported is the event’s only organizer and can’t judge it.",
    ]);
  });

  it("keeps the line about nudity and violence to those reasons", () => {
    const report = sampleReport({ escalationReasons: ["SEVERE_REASON", "CHILD_SAFETY"] });
    expect(describeEscalations(report)).toEqual([
      "Child safety: only moderators handle these. The photo is hidden from everyone.",
    ]);
  });

  it.each([[["UNKNOWN" as const]], [[]]])("always says something, even for %j", (escalationReasons) => {
    expect(describeEscalations(sampleReport({ escalationReasons }))).toHaveLength(1);
  });
});

describe("describeClosing", () => {
  const closing = (changes: Parameters<typeof sampleReport>[0]) =>
    describeClosing(sampleReport({ closedByRole: "PLATFORM", resolvedById: "someone-else", ...changes }), ME);

  it.each([
    [{ closedReason: "PHOTO_REMOVED", resolvedById: ME }, "Photo removed by you."],
    [{ closedReason: "PHOTO_REMOVED", targetType: "EVENT" }, "Cover removed by a moderator."],
    [{ closedReason: "MEMBER_REMOVED", closedByRole: "ORGANIZER" }, "Member removed from the event by an organizer."],
    [{ closedReason: "EVENT_DELETED", closedByRole: "SYSTEM" }, "The event was deleted before anyone decided."],
    [
      { closedReason: "PHOTO_DELETED", closedByRole: "SUBJECT" },
      "The person who added the photo deleted it before anyone decided.",
    ],
    [{ closedReason: null, closedByRole: null }, "Closed. The reason isn’t known."],
    [{ closedReason: "UNKNOWN" }, "Closed by a moderator. The reason isn’t known."],
  ] as const)("%j", (changes, text) => {
    expect(closing(changes)).toBe(text);
  });
});

describe("deadlineOf", () => {
  const report = sampleReport({ createdAt: "2026-12-17T10:00:00.000Z", escalatedAt: "2026-12-18T10:00:00.000Z" });

  it("is the legal limit when there is one", () => {
    expect(deadlineOf(report)).toBe(report.removalDueAt);
  });

  it("is otherwise 24 hours in the queue it is in", () => {
    expect(deadlineOf({ ...report, removalDueAt: null })).toBe("2026-12-19T10:00:00.000Z");
    expect(deadlineOf({ ...report, removalDueAt: null, escalatedAt: null, queue: "ORGANIZERS" })).toBe(
      "2026-12-18T10:00:00.000Z",
    );
  });
});

describe("reasonTone", () => {
  it("is red for the two reasons with a legal procedure, closed or not", () => {
    expect(reasonTone(sampleReport({ status: "ACTIONED" }))).toBe("red");
    expect(reasonTone(sampleReport({ reason: "CHILD_SAFETY" }))).toBe("red");
  });

  it("is amber while a report keeps its event under review", () => {
    const report = sampleReport({ reason: "OTHER", escalationReasons: ["EVENT_UNDER_REVIEW"] });
    expect(reasonTone(report)).toBe("amber");
    expect(reasonTone({ ...report, status: "DISMISSED" })).toBe("gray");
  });
});
