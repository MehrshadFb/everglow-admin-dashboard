import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { LoadedAt } from "@/components/ui/loaded-at";
import { RetryButton } from "@/components/ui/retry-button";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  refresh.mockReset();
});

const Broken = (): never => {
  throw new Error("down");
};

describe("LoadBoundary", () => {
  it("says what is missing, and leaves the rest of the page alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <>
        <p>The rest</p>
        <LoadBoundary what="The things">
          <Broken />
        </LoadBoundary>
      </>,
    );
    expect(screen.getByText("The rest")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("The things didn’t load.");
    expect(screen.getByRole("button", { name: "Try Again" })).toBeTruthy();
  });
});

describe("RetryButton", () => {
  it("says that it is working, and can't be pressed twice", async () => {
    let finish = () => {};
    const retry = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<RetryButton retry={retry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    const button = screen.getByRole("button", { name: "Trying…" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button);
    expect(retry).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(screen.getByRole("button", { name: "Try Again" }).getAttribute("aria-disabled")).toBeNull();
  });
});

describe("LoadedAt", () => {
  it("loads again only when someone asks", () => {
    vi.useFakeTimers();
    render(<LoadedAt now={Date.now()} />);
    act(() => void vi.advanceTimersByTime(10 * 60_000));
    expect(screen.getByText("10 min ago")).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Refresh Page" }));
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
