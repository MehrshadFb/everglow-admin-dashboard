import { formatValue, type ValueFormat } from "@/components/charts/format";
import type { Range, Total } from "@/features/measure/api";
import { isWeekend, longDay, shortDay } from "@/features/measure/period";

const DAY_MS = 86_400_000;

/** "in the last 30 days", or on which part of them when some weren't counted. */
export const inPeriod = ({ days, daysCounted, collectedFrom, to }: Range) => {
  // The charts by week ask for whole weeks, and nobody counts 84 days.
  if (daysCounted >= days) return `in the last ${days > 30 && days % 7 === 0 ? `${days / 7} weeks` : `${days} days`}`;
  if (collectedFrom === null) return "so far";
  const sinceStart = (Date.parse(to) - Date.parse(collectedFrom)) / DAY_MS + 1;
  // Nothing is missing, it only started later.
  if (daysCounted === sinceStart) return `since counting started on ${shortDay(collectedFrom)}`;
  return `on the ${daysCounted} of ${days} days that ${daysCounted === 1 ? "was" : "were"} counted`;
};

type Change = { text: string; tone: "good" | "bad" | "plain" };

type ChangeOptions = {
  /** Whether more of it is welcome. "neither" for numbers that only tell. */
  more: "good" | "bad" | "neither";
  /** A share of the number before, or how many more. */
  as?: "percent" | ValueFormat;
};

/** Written with a real minus sign, which is as wide as the plus. */
const signed = (value: number, text: string) => `${value > 0 ? "+" : "−"}${text}`;

/** "+14%" against the same number of days before. Undefined when Everglow can't compare the two. */
export const changeOf = ({ value, previous }: Total, { more, as = "percent" }: ChangeOptions): Change | undefined => {
  if (value === null || previous === null) return undefined;
  const difference = value - previous;
  // Nothing is a percentage of zero.
  if (as === "percent" && previous === 0) return changeOf({ value, previous }, { more, as: "count" });

  const size = as === "percent" ? Math.abs(difference) / previous : Math.abs(difference);
  const text = formatValue(size, as);
  if (Number.parseFloat(text) === 0) return { text: "No change", tone: "plain" };
  if (more === "neither") return { text: signed(difference, text), tone: "plain" };
  return { text: signed(difference, text), tone: difference > 0 === (more === "good") ? "good" : "bad" };
};

/** Under two weeks a pattern can be chance. */
const DAYS_FOR_A_PATTERN = 14;

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** One sentence on what stands out in a chart of days, or why nothing can yet. */
export const standsOut = (days: { day: string; value: number | null }[]) => {
  const counted = days.flatMap(({ day, value }) => (value === null ? [] : [{ day, value }]));
  if (counted.length < DAYS_FOR_A_PATTERN) return "It’s too early to see a pattern.";

  const weekend = average(counted.filter(({ day }) => isWeekend(day)).map(({ value }) => value));
  const weekday = average(counted.filter(({ day }) => !isWeekend(day)).map(({ value }) => value));
  if (weekday > 0 && weekend / weekday >= 1.25) {
    const times = weekend / weekday;
    if (times >= 1.75)
      return `Weekends run about ${times < 2.5 ? "twice" : `${Math.round(times)} times`} as high as weekdays.`;
    return `Weekends run about ${formatValue(times - 1, "percent")} higher than weekdays.`;
  }

  const busiest = counted.reduce((most, one) => (one.value > most.value ? one : most));
  return busiest.value === 0 ? "" : `The busiest day was ${longDay(busiest.day)}, with ${formatValue(busiest.value)}.`;
};

/** Null when there is nothing to take a share of, which isn't 0%. */
export const share = (part: number | null, whole: number | null) =>
  part === null || whole === null || whole === 0 ? null : part / whole;

/** "+5 pts" between two shares. */
export const pointsBetween = (now: number | null, before: number | null, more: "good" | "bad"): Change | undefined => {
  if (now === null || before === null) return undefined;
  // From the rounded shares, so it agrees with what is on the screen.
  const points = Math.round(now * 100) - Math.round(before * 100);
  if (points === 0) return { text: "No change", tone: "plain" };
  const text = signed(points, `${Math.abs(points)} ${Math.abs(points) === 1 ? "pt" : "pts"}`);
  return { text, tone: points > 0 === (more === "good") ? "good" : "bad" };
};

/** With fewer than this, one party would decide what the numbers say. */
export const LEAST_PEOPLE = 50;
export const LEAST_GALLERIES = 20;

/** "1 gallery", "204 galleries". */
export const countOf = (count: number, one: string, many: string) =>
  `${formatValue(count)} ${count === 1 ? one : many}`;
