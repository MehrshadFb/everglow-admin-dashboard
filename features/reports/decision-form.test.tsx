import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { suspendEvent } from "@/features/events/actions";
import { decideReport } from "@/features/reports/actions";
import { DecisionForm } from "@/features/reports/decision-form";
import { verdictsFor } from "@/features/reports/verdicts";
import { sampleReport } from "@/testing/sample-report";
import { stubDialog, typeWord } from "@/testing/stub-dialog";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast", () => ({ useToast: () => toast }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/reports/actions", () => ({ decideReport: vi.fn() }));
vi.mock("@/features/events/actions", () => ({ suspendEvent: vi.fn() }));

const form = (changes: Parameters<typeof sampleReport>[0] = {}, closing: string | null = null) => {
  const report = sampleReport(changes);
  return (
    <DecisionForm
      reportId={report.id}
      eventId={report.eventId}
      about="Photo by @petra.lund in “Lake weekend”"
      verdicts={closing ? [] : verdictsFor(report, 0)}
      closing={closing}
    />
  );
};
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const confirm = (name: string) =>
  act(async () => void fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name })));

beforeAll(stubDialog);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("DecisionForm", () => {
  it("does nothing on the first click, and what was chosen on the second", async () => {
    vi.mocked(decideReport).mockResolvedValue(null);
    render(form());
    fireEvent.click(screen.getByRole("radio", { name: /^Dismiss Report/ }));
    click("Dismiss Report");
    expect(decideReport).not.toHaveBeenCalled();
    await confirm("Dismiss Report");
    expect(decideReport).toHaveBeenCalledWith({ reportId: sampleReport().id, action: "DISMISS" });
    expect(toast).toHaveBeenCalledExactlyOnceWith({
      message: "The report on the photo by @petra.lund is dismissed.",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks what happens to a member's other photos", async () => {
    vi.mocked(decideReport).mockResolvedValue(null);
    render(form({ targetType: "MEMBER", reason: "SPAM", photoId: null }));
    click("Remove Member");
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /^Delete Photos/ }));
    await confirm("Remove Member");
    expect(decideReport).not.toHaveBeenCalled();
    typeWord("Petra.Lund");
    await confirm("Remove Member");
    expect(decideReport).toHaveBeenCalledWith({
      reportId: sampleReport().id,
      action: "REMOVE_MEMBER",
      photos: "DELETE",
    });
  });

  it("suspends the event for a report about it", async () => {
    vi.mocked(suspendEvent).mockResolvedValue(null);
    render(form({ targetType: "EVENT", reason: "SPAM" }));
    click("Suspend Event");
    await confirm("Suspend Event");
    expect(suspendEvent).toHaveBeenCalledWith({ eventId: sampleReport().eventId });
  });

  it("doesn't claim that nothing happened when the answer is lost", async () => {
    vi.mocked(decideReport).mockRejectedValue(new TypeError("failed"));
    render(form());
    click("Remove Photo");
    typeWord("petra.lund");
    await confirm("Remove Photo");
    expect(screen.getByRole("alert").textContent).toContain("may or may not");
    expect(toast).not.toHaveBeenCalled();
  });

  it("still says why nothing happened when the page behind it shows the report as closed", async () => {
    vi.mocked(decideReport).mockResolvedValue({ message: "Someone else closed it.", next: "reload" });
    const { rerender } = render(form());
    click("Remove Photo");
    typeWord("petra.lund");
    await confirm("Remove Photo");
    rerender(form({}, "Dismissed by a moderator."));
    expect(screen.getByRole("alert").textContent).toBe("Someone else closed it.");
  });

  it("puts the focus on the outcome once the report has closed", () => {
    const { rerender } = render(form());
    rerender(form({}, "Photo removed by you."));
    expect(document.activeElement!.textContent).toContain("Report Closed: Photo removed by you.");
  });

  it("leaves the focus alone on a report that was closed before", () => {
    render(form({}, "Dismissed by a moderator."));
    expect(document.activeElement).toBe(document.body);
  });
});
