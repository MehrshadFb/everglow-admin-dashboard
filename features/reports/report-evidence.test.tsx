import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportEvidence } from "@/features/reports/report-evidence";
import { sampleReport } from "@/testing/sample-report";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(cleanup);

const now = Date.parse("2026-12-18T10:00:00.000Z");
const show = (...args: Parameters<typeof sampleReport>) =>
  render(<ReportEvidence report={sampleReport(...args)} now={now} />);
const button = (name: string) => screen.queryByRole("button", { name });

describe("ReportEvidence", () => {
  it("offers the photo of an open report", () => {
    show();
    expect(button("View Photo")).not.toBeNull();
  });

  it("offers a cover although the API says nothing about its file", () => {
    show({ targetType: "EVENT", evidence: { ...sampleReport().evidence!, contentType: null, sizeBytes: null } });
    expect(button("View Cover")).not.toBeNull();
  });

  it("offers a closed report's photo only while it is held", () => {
    show({ status: "ACTIONED", holdUntil: "2026-12-18T09:00:00.000Z" });
    expect(button("View Photo")).toBeNull();
    cleanup();
    show({ status: "ACTIONED", holdUntil: "2026-12-19T09:00:00.000Z" });
    expect(button("View Photo")).not.toBeNull();
  });

  it("has no place for a member report", () => {
    expect(show({ targetType: "MEMBER" }).container.innerHTML).toBe("");
  });

  it("says before the click that a HEIC photo needs Safari", () => {
    show({ evidence: { ...sampleReport().evidence!, contentType: "image/heic" } });
    expect(screen.getByText(/only Safari can show/)).toBeDefined();
  });
});
