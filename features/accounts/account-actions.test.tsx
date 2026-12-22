import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AccountActions } from "@/features/accounts/account-actions";
import { liftSuspension, suspendAccount } from "@/features/accounts/actions";
import { stubDialog } from "@/testing/stub-dialog";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast", () => ({ useToast: () => toast }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/features/accounts/actions", () => ({ liftSuspension: vi.fn(), suspendAccount: vi.fn() }));

const actions = (isSuspended: boolean) => (
  <AccountActions
    userId="a1"
    isSuspended={isSuspended}
    person="Petra Lund (@petra.lund)"
    name="@petra.lund"
    suspension={["They are out."]}
    lifting={["They are back."]}
  />
);
const buttons = () => screen.getAllByRole("button").map(({ textContent }) => textContent);
const confirm = (name: string) =>
  act(async () => void fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name })));

beforeAll(stubDialog);
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("AccountActions", () => {
  it.each([
    [false, "Suspend Account", suspendAccount, "They are out.", "@petra.lund is suspended."],
    [true, "Lift Suspension", liftSuspension, "They are back.", "@petra.lund is no longer suspended."],
  ])("asks, does it, and says so while the page changes (suspended: %s)", async (before, label, change, text, done) => {
    vi.mocked(change).mockResolvedValue(null);
    const { rerender } = render(actions(before));
    expect(buttons()).toEqual([label]);
    fireEvent.click(screen.getByRole("button", { name: label }));
    const dialog = within(screen.getByRole("dialog", { name: label }));
    expect(dialog.getByText("Petra Lund (@petra.lund)")).toBeDefined();
    expect(dialog.getByText(text)).toBeDefined();
    expect(change).not.toHaveBeenCalled();

    // The new page arrives with the answer, before the dialog has closed.
    vi.mocked(change).mockImplementation(async () => {
      rerender(actions(!before));
      return null;
    });
    await confirm(label);
    expect(change).toHaveBeenCalledWith({ userId: "a1" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(toast).toHaveBeenCalledExactlyOnceWith({ message: done });
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Account Status" }));
    expect(buttons()).not.toEqual([label]);
  });

  it("stays open and says why when it was refused", async () => {
    vi.mocked(suspendAccount).mockResolvedValue({ message: "This account belongs to a moderator.", next: "stop" });
    render(actions(false));
    fireEvent.click(screen.getByRole("button", { name: "Suspend Account" }));
    await confirm("Suspend Account");
    expect(screen.getByRole("alert").textContent).toBe("This account belongs to a moderator.");
    expect(toast).not.toHaveBeenCalled();
  });

  it("says to check first when the answer is lost", async () => {
    vi.mocked(suspendAccount).mockRejectedValue(new TypeError("failed"));
    render(actions(false));
    fireEvent.click(screen.getByRole("button", { name: "Suspend Account" }));
    await confirm("Suspend Account");
    expect(screen.getByRole("alert").textContent).toContain("Reload to see before you try again");
  });
});
