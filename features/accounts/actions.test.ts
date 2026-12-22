// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { liftSuspension, suspendAccount } from "@/features/accounts/actions";
import { apiSend } from "@/lib/api/client";

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiSend: vi.fn() }));

const userId = "a0000000-0000-4000-8000-000000000001";

afterEach(() => void vi.clearAllMocks());

describe("changing an account", () => {
  it.each([
    [suspendAccount, "suspend"],
    [liftSuspension, "unsuspend"],
  ])("asks Everglow to do it, and only for an id", async (change, route) => {
    await expect(change({ userId })).resolves.toBeNull();
    expect(apiSend).toHaveBeenCalledWith({ method: "POST", path: `/api/v2/admin/users/${userId}/${route}` });
    await expect(change({ userId: "../me" })).resolves.toMatchObject({ next: "stop" });
    expect(apiSend).toHaveBeenCalledTimes(1);
  });
});
