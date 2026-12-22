import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DateTime, DeadlineTitle, TimeAgo, TimeLeft } from "@/components/ui/time";
import { HOUR, MINUTE } from "@/lib/time";

const now = Date.parse("2026-12-18T19:12:00Z");
const after = (ms: number) => new Date(now + ms).toISOString();

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TimeLeft", () => {
  it("keeps counting while the page stays open", () => {
    render(<TimeLeft at={after(HOUR + 30 * MINUTE)} now={now} overdue="Overdue" />);
    expect(screen.getByText("1h")).toBeDefined();
    act(() => vi.advanceTimersByTime(45 * MINUTE));
    expect(screen.getByText("45 min")).toBeDefined();
    expect(screen.queryByText("Overdue")).toBeNull();
    act(() => vi.advanceTimersByTime(HOUR));
    expect(screen.getByText("15 min over").className).toContain("text-red-900");
    expect(screen.getByText("Overdue")).toBeDefined();
  });

  it.each([
    [9 * HOUR, false, ""],
    [9 * HOUR, true, "text-red-900"],
    [3 * HOUR, false, "text-amber-900"],
  ])("with %i ms left and urgent %s has the color %s", (ms, urgent, color) => {
    const { container } = render(<TimeLeft at={after(ms)} now={now} overdue="Overdue" urgent={urgent} />);
    expect(/text-\w+-900/.exec(container.innerHTML)?.[0] ?? "").toBe(color);
  });
});

describe("DeadlineTitle", () => {
  it.each([
    [9 * HOUR, "9h Left"],
    [-3 * HOUR, "3h Past Legal Limit"],
    [-1, "Just Past Legal Limit"],
  ])("with %i ms left says %s", (ms, text) => {
    render(<DeadlineTitle at={after(ms)} now={now} overdue="Past Legal Limit" />);
    expect(screen.getByRole("time").textContent).toBe(text);
  });
});

describe("TimeAgo", () => {
  it("counts from the server's time, whatever this computer's clock says", () => {
    vi.setSystemTime(0);
    render(<TimeAgo at={after(-39 * HOUR)} now={now} />);
    expect(screen.getByText("39h ago")).toBeDefined();
  });
});

describe("DateTime", () => {
  it("says UTC until it knows the reader's time zone", () => {
    expect(renderToString(<DateTime at="2026-12-19T10:12:00.000Z" />)).toContain("Dec 19, 2026, 10:12 AM UTC");
    render(<DateTime at="2026-12-19T10:12:00.000Z" />);
    expect(screen.getByRole("time").textContent).not.toContain("UTC");
  });
});
