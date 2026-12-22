import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IssueFilters, IssueMenus } from "@/features/work/issue-filters";
import { type IssueView, readIssueView } from "@/features/work/issue-view";

vi.mock("@/features/work/choices", () => ({ listChoices: vi.fn(async () => choices) }));

const DANA = "00000000-0000-4000-8000-000000000001";
const SAM = "00000000-0000-4000-8000-000000000002";
const person = (id: string, name: string) => ({ id, name, kind: "PERSON" as const, handle: name.toLowerCase() });

const choices = {
  statuses: [],
  priorities: ["URGENT" as const],
  types: [],
  areas: [],
  labels: [],
  projects: [],
  members: [person(SAM, "Sam"), person(DANA, "Dana")],
};

const actor = { kind: "PERSON" as const, id: DANA };
const viewOf = (view: Partial<IssueView>) => ({ ...readIssueView({}), ...view });
const show = (view: Partial<IssueView>) => render(<IssueMenus view={viewOf(view)} choices={choices} actor={actor} />);

afterEach(cleanup);

describe("IssueMenus", () => {
  it("offers you first, and keeps the other filters in each link", () => {
    show({ priority: "URGENT", status: "DONE" });
    const names = screen.getAllByRole("link", { hidden: true }).map((link) => link.textContent);
    expect(names.slice(0, 4)).toEqual(["Any Assignee", "Unassigned", "Dana (You)", "Sam"]);
    expect(screen.getByRole("link", { name: "Sam", hidden: true }).getAttribute("href")).toBe(
      `/issues?assignee=${SAM}&priority=urgent&status=done`,
    );
    expect(screen.getByRole("button", { name: "Priority: Urgent" })).toBeDefined();
  });

  it("says so when the address names someone who isn't on the list", () => {
    show({ assignee: "00000000-0000-4000-8000-000000000009" });
    expect(screen.getByRole("button", { name: "Assignee: Other Assignee" })).toBeDefined();
  });

  it("starts at the first page when anything changes", () => {
    show({ page: { number: 2, cursors: ["abc"] }, assignee: SAM });
    expect(screen.getByRole("link", { name: "Urgent", hidden: true }).getAttribute("href")).toBe(
      `/issues?assignee=${SAM}&priority=urgent`,
    );
  });
});

describe("IssueFilters", () => {
  const showBar = (view: Partial<IssueView>) =>
    act(async () => render(<IssueFilters view={viewOf(view)} actor={actor} />));

  it("searches within the other filters and from the first page", async () => {
    const { container } = await showBar({ page: { number: 2, cursors: ["abc"] }, assignee: SAM });
    expect(screen.getByRole("searchbox")).toBeDefined();
    const kept = [...container.querySelectorAll<HTMLInputElement>("input[type=hidden]")].map(({ name }) => name);
    expect(kept).toEqual(["assignee"]);
  });

  it.each([
    [{ status: "DONE" as const }, null],
    [{ status: "DONE" as const, search: "photo" }, "/issues?status=done"],
  ])("offers to clear the filters of %j: %s", async (view, href) => {
    await showBar(view);
    const link = screen.queryByRole("link", { name: "Clear Filters" });
    expect(link?.getAttribute("href") ?? null).toBe(href);
  });
});
