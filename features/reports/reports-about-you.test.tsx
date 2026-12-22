import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReportsAboutYou } from "@/features/reports/reports-about-you";

afterEach(cleanup);

const report = {
  id: "ab000000-0000-4000-8000-000000000001",
  status: "OPEN" as const,
  createdAt: "2026-12-18T10:00:00.000Z",
  removalDueAt: null,
  waitsForAnotherModerator: true,
};
const now = Date.parse("2026-12-18T14:00:00.000Z");

describe("ReportsAboutYou", () => {
  it("gives the ID to hand over, and no way in", () => {
    render(<ReportsAboutYou reports={[report]} now={now} />);
    expect(screen.getByText(report.id)).toBeDefined();
    expect(screen.getByText(/another moderator today/)).toBeDefined();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("opens it only when nobody else can take it", () => {
    render(<ReportsAboutYou reports={[{ ...report, waitsForAnotherModerator: false }]} now={now} />);
    expect(screen.getByRole("link", { name: "Open Report" }).getAttribute("href")).toBe(`/reports/${report.id}`);
    expect(screen.queryByText(/another moderator today/)).toBeNull();
  });

  it("isn't there without any", () => {
    const { container } = render(<ReportsAboutYou reports={[]} now={now} />);
    expect(container.innerHTML).toBe("");
  });
});
