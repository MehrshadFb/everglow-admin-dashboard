import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { editTitle, endReview, removeCover, restoreEvent, suspendEvent } from "@/features/events/actions";
import { EventActions } from "@/features/events/event-actions";
import { EventContent } from "@/features/events/event-content";
import { stubDialog, typeWord } from "@/testing/stub-dialog";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast", () => ({ useToast: () => toast }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/features/events/actions", () => ({
  editTitle: vi.fn(),
  endReview: vi.fn(),
  removeCover: vi.fn(),
  restoreEvent: vi.fn(),
  suspendEvent: vi.fn(),
}));

const change = (text: string, finalWord: string | null = null) => ({ consequences: [text], finalWord });
const actions = (state: { isSuspended?: boolean; isUnderReview?: boolean } = {}, finalWord: string | null = null) => (
  <EventActions
    eventId="e1"
    title="Lake weekend"
    isSuspended={false}
    isUnderReview={false}
    {...state}
    suspension={change("It is hidden.")}
    restoration={change("It is back.", finalWord)}
    reviewEnd={change("People can join.", finalWord)}
  />
);
const content = (title = "Lake weekend") => (
  <EventContent
    eventId="e1"
    title={title}
    titleEdit={change("The new title shows.")}
    coverRemoval={change("It is deleted.", "Lake weekend")}
  />
);
const buttons = () => screen.getAllByRole("button").map(({ textContent }) => textContent);
const open = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const confirm = (name: string) =>
  act(async () => void fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name })));

beforeAll(stubDialog);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("EventActions", () => {
  it.each([
    [{}, ["Suspend Event"]],
    [{ isUnderReview: true }, ["End Review", "Suspend Event"]],
    [{ isSuspended: true }, ["Restore Event"]],
    [{ isSuspended: true, isUnderReview: true }, ["Restore Event"]],
  ])("offers what makes sense now: %j", (state, expected) => {
    render(actions(state));
    expect(buttons()).toEqual(expected);
  });

  it.each([
    [{}, "Suspend Event", suspendEvent, "It is hidden.", "“Lake weekend” is suspended."],
    [{ isSuspended: true }, "Restore Event", restoreEvent, "It is back.", "“Lake weekend” is restored."],
    [{ isUnderReview: true }, "End Review", endReview, "People can join.", "The review of “Lake weekend” is over."],
  ])("asks, does it, and says so (%j)", async (state, label, action, text, done) => {
    vi.mocked(action).mockResolvedValue(null);
    render(actions(state));
    open(label);
    expect(within(screen.getByRole("dialog", { name: label })).getByText("“Lake weekend”")).toBeDefined();
    expect(screen.getByText(text)).toBeDefined();
    expect(action).not.toHaveBeenCalled();
    await confirm(label);
    expect(action).toHaveBeenCalledWith({ eventId: "e1" });
    expect(toast).toHaveBeenCalledExactlyOnceWith({ message: done });
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Event Status" }));
  });

  it("asks for the title when photos are lost with it", async () => {
    vi.mocked(endReview).mockResolvedValue(null);
    render(actions({ isUnderReview: true }, "Lake weekend"));
    open("End Review");
    await confirm("End Review");
    expect(endReview).not.toHaveBeenCalled();
    typeWord("lake weekend");
    await confirm("End Review");
    expect(endReview).toHaveBeenCalledTimes(1);
  });
});

describe("EventContent", () => {
  it("shows the old title next to the new one, and sends only a title that can be one", async () => {
    vi.mocked(editTitle).mockImplementation(async () => {
      rerender(content("Weekend"));
      return null;
    });
    const { rerender } = render(content());
    open("Edit Title");
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("Old Title").nextElementSibling!.textContent).toBe("Lake weekend");
    await confirm("Edit Title");
    expect(screen.getByRole("alert").textContent).toContain("has now");
    fireEvent.change(dialog.getByRole("textbox", { name: "New Title" }), { target: { value: " Weekend " } });
    expect(editTitle).not.toHaveBeenCalled();
    await confirm("Edit Title");
    expect(editTitle).toHaveBeenCalledWith({ eventId: "e1", title: "Weekend" });
    expect(toast).toHaveBeenCalledExactlyOnceWith({ message: "The title is now “Weekend”." });
  });

  it("removes a cover only once the title is typed", async () => {
    vi.mocked(removeCover).mockResolvedValue(null);
    render(content());
    open("Remove Cover");
    await confirm("Remove Cover");
    expect(removeCover).not.toHaveBeenCalled();
    typeWord("Lake weekend");
    await confirm("Remove Cover");
    expect(removeCover).toHaveBeenCalledWith({ eventId: "e1" });
    expect(toast).toHaveBeenCalledExactlyOnceWith({ message: "“Lake weekend” has no cover now." });
    // Nothing else on the page can show it, so this stays.
    expect(document.activeElement!.textContent).toBe("The event has no cover now.");
  });
});
