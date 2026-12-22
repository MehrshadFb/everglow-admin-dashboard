import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, type Refusal } from "@/components/ui/confirm-dialog";
import { TextField } from "@/components/ui/field";
import { stubDialog, typeWord } from "@/testing/stub-dialog";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const onClose = vi.fn();
const onConfirm = vi.fn<(fields: FormData) => Promise<Refusal | null>>();

const open = (finalWord: string | null = null) =>
  render(
    <ConfirmDialog
      title="Suspend Event"
      about="“Lake weekend”"
      action="Suspend Event"
      finalWord={finalWord}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p>Its photos are hidden.</p>
      <TextField label="Why" name="why" defaultValue="Spam" hint="One line." />
    </ConfirmDialog>,
  );
const button = (name: string) => screen.queryByRole("button", { name });
const confirm = () => act(async () => void fireEvent.click(button("Suspend Event")!));

beforeAll(stubDialog);

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("ConfirmDialog", () => {
  it("does nothing until the second click, then hands over the fields and closes", async () => {
    onConfirm.mockResolvedValue(null);
    open();
    expect(screen.getByRole("dialog", { name: "Suspend Event" })).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Why", description: "One line." })).toBeDefined();
    expect(onConfirm).not.toHaveBeenCalled();
    await confirm();
    expect(onConfirm.mock.calls[0]![0].get("why")).toBe("Spam");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("says who or what it is about, and starts on Cancel", () => {
    open();
    expect(screen.getByRole("dialog", { description: /“Lake weekend” Its photos are hidden/ })).toBeDefined();
    expect(document.activeElement).toBe(button("Cancel"));
  });

  it("ignores the second click of the double click that opened it", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);
    onConfirm.mockResolvedValue(null);
    open();
    now.mockReturnValue(1_300);
    await confirm();
    expect(onConfirm).not.toHaveBeenCalled();
    now.mockReturnValue(2_000);
    await confirm();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    now.mockRestore();
  });

  it("leaves Enter in a field, and a key that is held, without effect", () => {
    open();
    expect(fireEvent.keyDown(screen.getByRole("textbox", { name: "Why" }), { key: "Enter" })).toBe(false);
    expect(fireEvent.keyDown(button("Cancel")!, { key: "Enter", repeat: true })).toBe(false);
    expect(fireEvent.keyDown(button("Cancel")!, { key: "Enter" })).toBe(true);
  });

  it("waits for the word before something that can't be undone", async () => {
    onConfirm.mockResolvedValue(null);
    open("Lake weekend");
    expect(screen.getByRole("dialog", { description: /This can’t be undone/ })).toBeDefined();
    typeWord("Lake");
    await confirm();
    fireEvent.submit(document.querySelector("form")!);
    expect((button("Suspend Event") as HTMLButtonElement).disabled).toBe(true);
    expect(onConfirm).not.toHaveBeenCalled();
    typeWord(" lake WEEKEND ");
    await confirm();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("Cancel and Escape do nothing but close", () => {
    open();
    fireEvent.click(button("Cancel")!);
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("can't be sent twice or closed while it is under way", async () => {
    let finish: (value: null) => void = () => {};
    onConfirm.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    open();
    await confirm();
    fireEvent.submit(document.querySelector("form")!);
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect((button("Working…") as HTMLButtonElement).disabled).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish(null));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stays open with the reason, and offers only what can help", async () => {
    onConfirm.mockResolvedValue({ message: "Try again in a minute.", next: "retry" });
    open();
    await confirm();
    expect(screen.getByRole("alert").textContent).toBe("Try again in a minute.");
    expect(onClose).not.toHaveBeenCalled();

    onConfirm.mockResolvedValue({ message: "Someone closed it first.", next: "reload" });
    await confirm();
    expect(button("Suspend Event")).toBeNull();
    fireEvent.click(button("Reload Page")!);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
