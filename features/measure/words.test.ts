import { describe, expect, it } from "vitest";
import { changeOf, inPeriod, pointsBetween, share, standsOut } from "@/features/measure/words";

describe("inPeriod", () => {
  const range = { from: "2026-11-21", to: "2026-12-20", days: 30, collectedFrom: "2026-01-01", daysCounted: 30 };

  it("names the period when every day was counted", () => {
    expect(inPeriod(range)).toBe("in the last 30 days");
    expect(inPeriod({ ...range, days: 84, daysCounted: 84 })).toBe("in the last 12 weeks");
  });

  it("has words for the time before anything was counted", () => {
    expect(inPeriod({ ...range, collectedFrom: null, daysCounted: 0 })).toBe("so far");
  });

  it("says since when, while counting is new", () => {
    expect(inPeriod({ ...range, collectedFrom: "2026-12-18", daysCounted: 3 })).toBe(
      "since counting started on Dec 18",
    );
  });

  it("says how many days a total covers when some were missed", () => {
    expect(inPeriod({ ...range, daysCounted: 28 })).toBe("on the 28 of 30 days that were counted");
    expect(inPeriod({ ...range, collectedFrom: "2026-12-01", daysCounted: 18 })).toBe(
      "on the 18 of 30 days that were counted",
    );
    expect(inPeriod({ ...range, daysCounted: 1 })).toBe("on the 1 of 30 days that was counted");
  });
});

describe("changeOf", () => {
  it.each([
    [{ value: 612, previous: 537 }, "good", { text: "+14%", tone: "good" }],
    [{ value: 500, previous: 1000 }, "good", { text: "−50%", tone: "bad" }],
    [{ value: 40, previous: 58 }, "bad", { text: "−31%", tone: "good" }],
    [{ value: 40, previous: 20 }, "neither", { text: "+100%", tone: "plain" }],
    [{ value: 1000, previous: 1001 }, "good", { text: "No change", tone: "plain" }],
    [{ value: 12, previous: 0 }, "good", { text: "+12", tone: "good" }],
    [{ value: 0, previous: 0 }, "good", { text: "No change", tone: "plain" }],
  ] as const)("compares %o when more is %s", (total, more, change) => {
    expect(changeOf(total, { more })).toEqual(change);
  });

  it("says nothing when either period wasn't fully counted", () => {
    expect(changeOf({ value: 612, previous: null }, { more: "good" })).toBeUndefined();
    expect(changeOf({ value: null, previous: null }, { more: "good" })).toBeUndefined();
  });

  it("can say how many more", () => {
    expect(
      changeOf({ value: 286 * 1024 ** 3, previous: 248 * 1024 ** 3 }, { more: "neither", as: "bytes" })?.text,
    ).toBe("+38 GB");
  });
});

describe("standsOut", () => {
  /** From Mon, Dec 1, 2025 on. */
  const days = (count: number, valueOf: (index: number, isWeekend: boolean) => number | null) =>
    Array.from({ length: count }, (_, index) => ({
      day: `2025-12-${String(index + 1).padStart(2, "0")}`,
      value: valueOf(index, index % 7 >= 5),
    }));

  it("doesn't read a pattern into the first two weeks", () => {
    expect(standsOut(days(13, () => 5))).toBe("It’s too early to see a pattern.");
    expect(standsOut(days(28, (index) => (index < 20 ? null : 5)))).toBe("It’s too early to see a pattern.");
  });

  it.each([
    [20, "Weekends run about twice as high as weekdays."],
    [31, "Weekends run about 3 times as high as weekdays."],
    [14, "Weekends run about 40% higher than weekdays."],
  ])("compares weekends of %i with weekdays of 10", (weekend, words) => {
    expect(standsOut(days(28, (_, isWeekend) => (isWeekend ? weekend : 10)))).toBe(words);
  });

  it("names the busiest day when weekends are like the rest", () => {
    expect(standsOut(days(14, (index) => (index === 2 ? 11 : 10)))).toBe("The busiest day was Wed, Dec 3, with 11.");
  });

  it("has nothing to add to zeros", () => {
    expect(standsOut(days(14, () => 0))).toBe("");
  });
});

describe("share", () => {
  it("is unknown, not 0%, when there is nothing to divide by", () => {
    expect(share(0, 0)).toBeNull();
    expect(share(null, 5)).toBeNull();
    expect(share(1, 4)).toBe(0.25);
  });
});

describe("pointsBetween", () => {
  it.each([
    [0.55, 0.5, { text: "+5 pts", tone: "good" }],
    [0.49, 0.5, { text: "−1 pt", tone: "bad" }],
    [0.501, 0.499, { text: "No change", tone: "plain" }],
  ])("compares %d with %d", (now, before, change) => {
    expect(pointsBetween(now, before, "good")).toEqual(change);
  });

  it("says nothing when one side is unknown", () => {
    expect(pointsBetween(0.5, null, "good")).toBeUndefined();
  });
});
