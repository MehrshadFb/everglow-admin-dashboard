import { afterEach, describe, expect, it, vi } from "vitest";
import { DAY, formatAgo, formatDate, formatLeft, formatUntil, HOUR, MINUTE } from "@/lib/time";

const now = Date.parse("2026-12-18T19:12:00Z");

describe("formatAgo", () => {
  it.each([
    [30_000, "Just now"],
    [12 * MINUTE, "12 min ago"],
    [59 * MINUTE + 59_000, "59 min ago"],
    [39 * HOUR + 50 * MINUTE, "39h ago"],
    [2 * DAY, "2 days ago"],
    [400 * DAY, "400 days ago"],
  ])("%i ms ago is %s", (ms, text) => {
    expect(formatAgo(now - ms, now)).toBe(text);
  });

  it("isn't confused by a server clock that runs a little ahead", () => {
    expect(formatAgo(now + 5_000, now)).toBe("Just now");
  });
});

describe("formatLeft", () => {
  it.each([
    [9 * HOUR + 59 * MINUTE, "9h"],
    [45 * MINUTE, "45 min"],
    [30_000, "Under 1 min"],
    [-30_000, "Just over"],
    [-3 * HOUR, "3h over"],
    [-5 * DAY, "5 days over"],
  ])("%i ms is %s", (ms, text) => {
    expect(formatLeft(now + ms, now)).toBe(text);
  });
});

afterEach(() => vi.unstubAllGlobals());

describe("formatDate", () => {
  const at = Date.parse("2026-12-19T03:12:00Z");

  it("follows the time zone, day included", () => {
    expect(formatDate(at, { style: "minute", timeZone: "UTC" })).toBe("Dec 19, 2026, 3:12 AM");
    expect(formatDate(at, { style: "minute", timeZone: "America/Toronto" })).toBe("Dec 18, 2026, 10:12 PM");
    expect(formatDate(at, { style: "date", timeZone: "America/Toronto" })).toBe("Dec 18, 2026");
  });

  it("reads the same in Safari, which puts “at” between a date and a time", () => {
    const { DateTimeFormat } = Intl;
    class SafariFormat {
      format: (when: number) => string;
      constructor(locale: string, options: Intl.DateTimeFormatOptions) {
        const { format } = new DateTimeFormat(locale, options);
        this.format = (when) => format(when).replace(/, (?=\d+:)/, " at ");
      }
    }
    vi.stubGlobal("Intl", { DateTimeFormat: SafariFormat });
    expect(formatDate(at, { style: "minute", timeZone: "UTC" })).toBe("Dec 19, 2026, 3:12 AM");
  });
});

describe("formatUntil", () => {
  it.each([
    [7 * DAY + HOUR, "in 7 days"],
    [47 * HOUR, "in 47h"],
    [MINUTE / 2, "in under 1 min"],
    [0, "now"],
    [-DAY, "now"],
  ])("%s ms ahead is %s", (ms, text) => {
    expect(formatUntil(now + ms, now)).toBe(text);
  });
});
