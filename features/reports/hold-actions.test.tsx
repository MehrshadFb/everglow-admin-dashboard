import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { holdReport, recordReferral, releaseReport } from "@/features/reports/actions";
import { KeepAsEvidence } from "@/features/reports/keep-as-evidence";
import { sampleReport } from "@/testing/sample-report";
import { stubDialog, typeWord } from "@/testing/stub-dialog";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast", () => ({ useToast: () => toast }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/features/reports/actions", () => ({
  holdReport: vi.fn(),
  recordReferral: vi.fn(),
  releaseReport: vi.fn(),
}));

const now = Date.parse("2026-12-18T10:00:00.000Z");
const reportId = sampleReport().id;
const show = (changes: Parameters<typeof sampleReport>[0] = {}) =>
  render(<KeepAsEvidence report={sampleReport(changes)} now={now} />);
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const confirm = (name: string) =>
  act(async () => void fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name })));
const HELD = { holdUntil: "2027-06-01T00:00:00.000Z", holdReason: "INTIMATE_IMAGE" as const };

beforeAll(stubDialog);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("KeepAsEvidence", () => {
  it("leaves a hold alone whose reason is newer than this dashboard, and still records an authority report", () => {
    show({ ...HELD, holdReason: "UNKNOWN" });
    expect(screen.getByText("Newer than this dashboard")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Change Hold" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Release Hold" })).toBeNull();
    expect(screen.getByRole("button", { name: "Record Authority Report" })).toBeDefined();
  });

  it("holds through the end of the day that was picked, where the moderator is", async () => {
    vi.stubEnv("TZ", "America/Toronto");
    vi.mocked(holdReport).mockResolvedValue(null);
    show();
    expect(screen.queryByRole("button", { name: "Release Hold" })).toBeNull();
    click("Set Hold");
    fireEvent.change(screen.getByLabelText("Hold Until"), { target: { value: "2027-03-01" } });
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "LEGAL" } });
    await confirm("Set Hold");
    expect(holdReport).toHaveBeenCalledWith({ reportId, until: "2027-03-02T04:59:59.999Z", reason: "LEGAL" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(toast).toHaveBeenCalledExactlyOnceWith({ message: "The report on the photo by @petra.lund is held." });
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Hold" }));
  });

  it("doesn't say it worked when it was refused, and keeps what was typed", async () => {
    vi.mocked(holdReport).mockResolvedValue({ message: "Too many.", next: "retry" });
    show();
    click("Set Hold");
    fireEvent.change(screen.getByLabelText("Hold Until"), { target: { value: "2027-03-01" } });
    await confirm("Set Hold");
    expect(toast).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Too many.");
    expect((screen.getByLabelText("Hold Until") as HTMLInputElement).value).toBe("2027-03-01");
  });

  it("shows the same day in the field and on the page, also when nobody picked it", () => {
    vi.stubEnv("TZ", "America/Toronto");
    // A year after an authority report at 9 PM.
    show({ ...HELD, holdUntil: "2027-12-23T02:00:00.000Z" });
    expect(screen.getByText("Dec 22, 2027, 9:00 PM")).toBeDefined();
    click("Change Hold");
    expect((screen.getByLabelText("Hold Until") as HTMLInputElement).value).toBe("2027-12-22");
  });

  it.each(["America/Los_Angeles", "America/Toronto", "Asia/Kolkata", "Pacific/Kiritimati"])(
    "never makes a hold from Toronto shorter when its day stays as it is: %s",
    async (zone) => {
      vi.stubEnv("TZ", zone);
      vi.mocked(holdReport).mockResolvedValue(null);
      const holdUntil = "2027-02-11T04:59:59.999Z";
      show({ ...HELD, holdUntil });
      click("Change Hold");
      await confirm("Change Hold");
      expect(Date.parse(vi.mocked(holdReport).mock.calls[0]![0].until)).toBeGreaterThanOrEqual(Date.parse(holdUntil));
    },
  );

  it("starts a change from the hold there is", () => {
    vi.stubEnv("TZ", "UTC");
    show(HELD);
    click("Change Hold");
    expect((screen.getByLabelText("Hold Until") as HTMLInputElement).value).toBe("2027-06-01");
    expect((screen.getByLabelText("Reason") as HTMLSelectElement).value).toBe("INTIMATE_IMAGE");
  });

  it("warns that releasing a removed intimate image deletes our copy at once", async () => {
    vi.mocked(releaseReport).mockResolvedValue(null);
    show({ ...HELD, status: "ACTIONED" });
    click("Release Hold");
    expect(screen.getByText(/deleted at once/)).toBeDefined();
    await confirm("Release Hold");
    expect(releaseReport).not.toHaveBeenCalled();
    typeWord(sampleReport().eventTitle);
    await confirm("Release Hold");
    expect(releaseReport).toHaveBeenCalledWith({ reportId });
  });

  it("says that a report to the authorities keeps it held anyway", () => {
    show({
      ...HELD,
      status: "ACTIONED",
      holdUntil: "2028-12-01T00:00:00.000Z",
      authorityReportedAt: "2026-12-01T00:00:00.000Z",
    });
    click("Release Hold");
    expect(screen.getByText(/stay held until/)).toBeDefined();
    expect(screen.queryByText(/deleted at once/)).toBeNull();
  });

  it("writes down the number the authorities gave", async () => {
    vi.mocked(recordReferral).mockResolvedValue(null);
    show({ reason: "CHILD_SAFETY" });
    click("Record Authority Report");
    fireEvent.change(screen.getByLabelText("Report Number"), { target: { value: "SAMPLE-1234" } });
    const at = (screen.getByLabelText("Reported On") as HTMLInputElement).value;
    await confirm("Record Report");
    expect(recordReferral).toHaveBeenCalledWith({
      reportId,
      reference: "SAMPLE-1234",
      submittedAt: new Date(at).toISOString(),
    });
  });
});
