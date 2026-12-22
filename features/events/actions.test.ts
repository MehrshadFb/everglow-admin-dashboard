// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { editTitle, endReview, removeCover, restoreEvent, suspendEvent } from "@/features/events/actions";
import { apiSend } from "@/lib/api/client";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiSend: vi.fn() }));

const eventId = "e0000000-0000-4000-8000-000000000001";

afterEach(() => void vi.clearAllMocks());

describe("changing an event", () => {
  it.each([
    [suspendEvent, "POST", "/suspend"],
    [restoreEvent, "POST", "/restore"],
    [endReview, "POST", "/lift-review"],
    [removeCover, "DELETE", "/cover"],
  ])("asks Everglow to do it, and only for an id (%#)", async (change, method, route) => {
    await expect(change({ eventId })).resolves.toBeNull();
    expect(apiSend).toHaveBeenCalledWith({ method, path: `/api/v2/admin/events/${eventId}${route}` });
    await expect(change({ eventId: "../me" })).resolves.toMatchObject({ next: "stop" });
    expect(apiSend).toHaveBeenCalledTimes(1);
  });

  it("sends a new title alone, so that the description stays", async () => {
    await expect(editTitle({ eventId, title: "Weekend" })).resolves.toBeNull();
    expect(apiSend).toHaveBeenCalledWith({
      method: "PATCH",
      path: `/api/v2/admin/events/${eventId}`,
      body: { title: "Weekend" },
    });
  });

  it("refuses a title the dialog would have refused", async () => {
    await expect(editTitle({ eventId, title: " " })).resolves.toMatchObject({ next: "stop" });
    expect(apiSend).not.toHaveBeenCalled();
  });
});
