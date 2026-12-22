import { act, cleanup, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { moveIssue } from "@/features/work/actions";
import { Board } from "@/features/work/board";
import type { BoardIssue } from "@/features/work/board-card";
import { BOARD_STATUSES } from "@/features/work/board-columns";
import { statusLabels } from "@/features/work/describe-issue";
import type { IssueStatus } from "@/features/work/generated/enums";
import { describeRefusal } from "@/features/work/refusals";
import { stubDialog } from "@/testing/stub-dialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/work/actions", () => ({ moveIssue: vi.fn() }));

const issueIn = (status: IssueStatus): BoardIssue => ({
  key: "EV-9",
  title: "Save photos",
  status,
  priority: "HIGH",
  type: { id: "t", name: "Bug" },
  area: { id: "a", name: "API" },
  labels: [],
  assignee: null,
  subIssueProgress: { done: 1, total: 3 },
});

const boardWith = (issue: BoardIssue, more = 0) => (
  <Board
    loadedAt={null}
    columns={BOARD_STATUSES.map((status) => {
      const issues = issue.status === status ? [issue] : [];
      return { status, issues, count: issues.length && issues.length + more, href: `/issues?status=${status}` };
    })}
  />
);

const column = (status: IssueStatus) =>
  within(screen.getByRole("heading", { level: 2, name: new RegExp(statusLabels[status]) }).closest("section")!);
const choose = (to: string) =>
  act(async () => fireEvent.click(screen.getByRole("button", { name: `Move to ${to}`, hidden: true })));

const dataTransfer = { setData: vi.fn(), effectAllowed: "", dropEffect: "" };
/** Drags the card over a column and lets it go there. Says whether the column would take it. */
const drag = async (to: IssueStatus) => {
  fireEvent.dragStart(screen.getByText("Save photos").closest("li")!, { dataTransfer });
  const target = screen.getByRole("heading", { level: 2, name: new RegExp(statusLabels[to]) }).closest("section")!;
  const over = createEvent.dragOver(target, { dataTransfer });
  fireEvent(target, over);
  if (over.defaultPrevented) await act(async () => fireEvent.drop(target, { dataTransfer }));
  return over.defaultPrevented;
};

beforeAll(stubDialog);
beforeEach(() => {
  vi.resetAllMocks();
  // jsdom has no popovers.
  HTMLElement.prototype.hidePopover = vi.fn();
  vi.mocked(moveIssue).mockResolvedValue({ saved: null });
});
afterEach(cleanup);

describe("Board", () => {
  it("moves a card by its menu, says so and takes the focus along", async () => {
    const { rerender } = render(boardWith(issueIn("TODO")));
    expect(screen.queryByRole("button", { name: "Move to Todo", hidden: true })).toBeNull();
    await choose("Done");
    rerender(boardWith(issueIn("DONE")));
    expect(moveIssue).toHaveBeenCalledExactlyOnceWith("EV-9", { from: "TODO", to: "DONE" });
    expect(screen.getByText("EV-9 moved to Done")).toBeDefined();
    expect(document.activeElement).toBe(column("DONE").getByRole("button", { name: "Move EV-9" }));
  });

  it("moves a card by dragging it to another column", async () => {
    render(boardWith(issueIn("TODO")));
    expect(await drag("IN_PROGRESS")).toBe(true);
    expect(moveIssue).toHaveBeenCalledExactlyOnceWith("EV-9", { from: "TODO", to: "IN_PROGRESS" });
  });

  it("doesn't take a card in its own column, or something else that is dragged over it", async () => {
    render(boardWith(issueIn("TODO")));
    expect(await drag("TODO")).toBe(false);
    fireEvent.dragEnd(screen.getByText("Save photos").closest("li")!);
    const target = screen.getByRole("heading", { level: 2, name: /Done/ }).closest("section")!;
    const over = createEvent.dragOver(target, { dataTransfer });
    fireEvent(target, over);
    expect(over.defaultPrevented).toBe(false);
  });

  it("moves one card at a time, and says which", async () => {
    let answer = (_: { saved: null }) => {};
    vi.mocked(moveIssue).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(boardWith(issueIn("TODO")));
    await choose("Done");
    expect(screen.getByText("Moving…")).toBeDefined();
    await choose("Backlog");
    await act(async () => answer({ saved: null }));
    expect(moveIssue).toHaveBeenCalledOnce();
    expect(screen.queryByText("Moving…")).toBeNull();
  });

  it("says why a card didn't move", async () => {
    vi.mocked(moveIssue).mockResolvedValue({ refusal: describeRefusal({ code: "OPEN_SUB_ISSUES", fields: [] }) });
    render(boardWith(issueIn("TODO")));
    await choose("Done");
    expect(screen.getByRole("dialog").textContent).toContain("open sub-issues");
    expect(screen.getByText("EV-9 Save photos")).toBeDefined();
    expect(column("TODO").getByText("Save photos")).toBeDefined();
  });

  it("says how many more there are, and which columns are empty", () => {
    render(boardWith(issueIn("TODO"), 7));
    expect(column("TODO").getByText("8")).toBeDefined();
    expect(column("TODO").getByRole("link", { name: "Show 7 More in Todo" }).getAttribute("href")).toBe(
      "/issues?status=TODO",
    );
    expect(column("DONE").getByText("No issues")).toBeDefined();
  });
});
