import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { saveIssue } from "@/features/work/actions";
import type { EditableIssue } from "@/features/work/editable-issue";
import { emptyForm } from "@/features/work/issue-form";
import { IssueTextCard } from "@/features/work/issue-text-card";
import { describeRefusal } from "@/features/work/refusals";
import { stubDialog } from "@/testing/stub-dialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/work/actions", () => ({ saveIssue: vi.fn() }));

const issueOf = (version: number, form: Partial<EditableIssue["form"]>): EditableIssue => ({
  key: "EV-9",
  version,
  form: { ...emptyForm, title: "Old title", description: "Old text", ...form },
  names: {
    type: { id: "t", name: "Bug" },
    area: { id: "a", name: "API" },
    project: null,
    assignee: null,
    labels: [],
    parent: null,
    blockedBy: [],
  },
});

let person = 0;
const show = (issue = issueOf(3, {}), memberId = `person-${++person}`) => {
  const card = (shown: EditableIssue) => (
    <IssueTextCard issue={shown} people={[]} memberId={memberId}>
      Old text
    </IssueTextCard>
  );
  const { rerender } = render(card(issue));
  return { memberId, update: (next: EditableIssue) => rerender(card(next)) };
};

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const EDIT = "Edit Title and Description";

beforeAll(stubDialog);
beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(saveIssue).mockResolvedValue({ saved: issueOf(4, {}) });
});
afterEach(cleanup);

describe("IssueTextCard", () => {
  it("saves only what was changed, says so and gives the focus back", async () => {
    show();
    await press(EDIT);
    expect(document.activeElement).toBe(field("Title"));
    fill("Title", "New title");
    await press("Save Changes");
    expect(saveIssue).toHaveBeenCalledExactlyOnceWith("EV-9", { version: 3, title: "New title" });
    expect(screen.getByText("Saved")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: EDIT }));
    expect(sessionStorage.length).toBe(0);
  });

  /** Presses Save, types on while the answer is on its way, and lets it arrive. */
  const saveAndType = async (answer: Awaited<ReturnType<typeof saveIssue>>, name: string, value: string) => {
    let arrive = () => {};
    vi.mocked(saveIssue).mockReturnValueOnce(new Promise((resolve) => (arrive = () => resolve(answer))));
    await press("Save Changes");
    fill(name, value);
    await act(async () => arrive());
  };

  it("keeps what is typed while it is being saved, and saves it on top of that", async () => {
    show();
    await press(EDIT);
    fill("Description", "My text");
    await saveAndType({ saved: issueOf(4, { description: "My text" }) }, "Description", "My text goes on");
    expect(screen.getByRole("status").textContent).toBe("Saved, without what you typed since");
    expect(field("Description").value).toBe("My text goes on");
    await press("Save Changes");
    expect(saveIssue).toHaveBeenLastCalledWith("EV-9", { version: 4, description: "My text goes on" });
    expect(sessionStorage.length).toBe(0);
  });

  it("keeps what is typed while someone else turns out to have been first", async () => {
    show();
    await press(EDIT);
    fill("Description", "My text");
    const refusal = describeRefusal({ code: "CHANGED_SINCE", fields: [] });
    await saveAndType({ refusal, newer: issueOf(5, { title: "Theirs" }) }, "Description", "My text goes on");
    expect(field("Title").value).toBe("Theirs");
    await press("Save Changes");
    expect(saveIssue).toHaveBeenLastCalledWith("EV-9", { version: 5, description: "My text goes on" });
  });

  it("asks the tracker for nothing when nothing changed", async () => {
    show();
    await press(EDIT);
    await press("Save Changes");
    expect(saveIssue).not.toHaveBeenCalled();
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("keeps the text when someone else was first, shows theirs, and saves on their version next", async () => {
    vi.mocked(saveIssue).mockResolvedValueOnce({
      refusal: describeRefusal({ code: "CHANGED_SINCE", fields: [] }),
      newer: issueOf(5, { title: "Their title", description: "Their text", status: "DONE" }),
    });
    show();
    await press(EDIT);
    fill("Description", "My text");
    await press("Save Changes");
    expect(field("Description").value).toBe("My text");
    expect(field("Title").value).toBe("Their title");
    expect(field("Their Description").value).toBe("Their text");
    expect(screen.getByRole("alert").textContent).toContain("Status is now Done.");
    await press("Save Changes");
    expect(saveIssue).toHaveBeenLastCalledWith("EV-9", { version: 5, description: "My text" });
  });

  it("keeps the text through a lost answer and a reload", async () => {
    vi.mocked(saveIssue).mockRejectedValue(new Error("Failed to fetch"));
    const { memberId } = show();
    await press(EDIT);
    fill("Description", "My text");
    await press("Save Changes");
    expect(screen.getByRole("alert").textContent).toContain("may or may not have happened");
    cleanup();
    show(issueOf(3, {}), memberId);
    await press("Continue Editing Title and Description");
    expect(field("Description").value).toBe("My text");
  });

  it("goes along when the page shows a newer version that didn't touch the text", async () => {
    const { update } = show();
    await press(EDIT);
    fill("Description", "My text");
    update(issueOf(4, { status: "DONE" }));
    await press("Save Changes");
    expect(saveIssue).toHaveBeenCalledExactlyOnceWith("EV-9", { version: 4, description: "My text" });
  });

  it("asks before it throws a change away", async () => {
    show();
    await press(EDIT);
    fill("Description", "My text");
    await press("Cancel");
    expect(field("Description").value).toBe("My text");
    // Browsers handle a form inside another form by themselves: they would reload the page and discard nothing.
    expect(screen.getByRole("dialog").closest("form")).toBeNull();
    expect(screen.getByText("EV-9 Old title")).toBeDefined();
    await press("Discard Changes");
    await press(EDIT);
    expect(field("Description").value).toBe("Old text");
  });
});
