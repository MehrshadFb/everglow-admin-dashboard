import { describe, expect, it } from "vitest";
import type { DayStatus } from "@/features/measure/api";
import { dayPoints } from "@/features/measure/days";

const day = (date: string, status: DayStatus, n: number | null) => ({ day: `2026-12-${date}`, status, n });

describe("dayPoints", () => {
  it("keeps a missing number missing, and says why", () => {
    const points = dayPoints(
      [
        day("01", "BEFORE_COLLECTION", null),
        day("02", "COUNTED", 0),
        day("03", "MISSING", null),
        day("04", "COUNTED_LATE", 4),
      ],
      ({ n }) => ({ n }),
    );
    expect(points.map(({ label, values, state }) => [label, values.n, state])).toEqual([
      ["Dec 1", null, "before"],
      ["Dec 2", 0, undefined],
      ["Dec 3", null, "missing"],
      ["Dec 4", 4, "late"],
    ]);
  });
});
