import { type Point, type PointState, trimBefore } from "@/components/charts/points";
import type { DayStatus } from "@/features/measure/api";
import { longDay, shortDay } from "@/features/measure/period";

/** The first days of counting fill at least a week of the chart, so one day isn't a sliver at its edge. */
const LEAST_DAYS = 7;

type Day = { day: string; status?: DayStatus };

const states: Record<DayStatus, PointState | undefined> = {
  COUNTED: undefined,
  COUNTED_LATE: "late",
  PARTIAL: "partial",
  MISSING: "missing",
  BEFORE_COLLECTION: "before",
};

/** One step of the chart for each day. Days without a status are read from the rows themselves and have no gaps. */
export const dayPoints = <T extends Day>(days: T[], valuesOf: (day: T) => Point["values"]): Point[] =>
  trimBefore(
    days.map((one) => ({
      label: shortDay(one.day),
      name: longDay(one.day),
      values: valuesOf(one),
      state: one.status && states[one.status],
    })),
    LEAST_DAYS,
  );
