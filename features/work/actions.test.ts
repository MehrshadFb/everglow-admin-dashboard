import { beforeEach, describe, expect, it, vi } from "vitest";
import { addIssue, moveIssue, saveIssue, searchIssues } from "@/features/work/actions";
import { createIssue } from "@/features/work/create-issue";
import { emptyForm, toInput } from "@/features/work/issue-form";
import type { IssueDetails } from "@/features/work/issue-shape";
import { getIssue } from "@/features/work/get-issue";
import { type IssueSummary, listIssues } from "@/features/work/list-issues";
import { updateIssue } from "@/features/work/update-issue";
import { getWorkAccess } from "@/features/work/work-access";
import { WorkError, type WorkErrorCode } from "@/features/work/work-error";
import { ApiError } from "@/lib/api/api-error";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/features/work/work-access", () => ({ getWorkAccess: vi.fn() }));
vi.mock("@/features/work/create-issue", () => ({ createIssue: vi.fn() }));
vi.mock("@/features/work/update-issue", () => ({ updateIssue: vi.fn() }));
vi.mock("@/features/work/list-issues", () => ({ listIssues: vi.fn() }));
vi.mock("@/features/work/get-issue", () => ({ getIssue: vi.fn() }));

const actor = { kind: "PERSON", id: "member" } as const;
const input = toInput({ ...emptyForm, title: "Title" });

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(getWorkAccess).mockResolvedValue({
    status: "in",
    actor,
    account: { name: "Lena", username: "lena", role: null },
  });
  vi.mocked(createIssue).mockResolvedValue({ key: "EV-9" } as IssueDetails);
});

describe("who may change something", () => {
  it("is asked with every change, and only the checked sign-in says who it is", async () => {
    await expect(addIssue(input)).resolves.toEqual({ saved: "EV-9" });
    expect(createIssue).toHaveBeenCalledExactlyOnceWith(actor, input);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    [{ status: "signed-out" as const }, "Your sign-in ended"],
    [{ status: "no-access" as const, reason: "suspended" as const }, "can’t use the issue tracker any more"],
    [{ status: "no-access" as const, reason: "not-staff" as const }, "can’t use the issue tracker any more"],
    [{ status: "down" as const, reason: "UNAVAILABLE" as const, account: null }, "couldn’t check your access"],
  ])("stops at %j", async (access, words) => {
    vi.mocked(getWorkAccess).mockResolvedValue(access);
    const answer = await addIssue(input);
    expect(answer.refusal?.message).toContain(words);
    expect(answer.refusal?.message).toContain("nothing was saved");
    expect(createIssue).not.toHaveBeenCalled();
  });

  it("stops when the Everglow API doesn't answer", async () => {
    vi.mocked(getWorkAccess).mockRejectedValue(new ApiError({ status: 503, code: "UNAVAILABLE" }));
    expect((await addIssue(input)).refusal?.message).toContain("nothing was saved");
    expect(createIssue).not.toHaveBeenCalled();
  });
});

describe("a refusal", () => {
  const refuse = async (code: WorkErrorCode, fields?: string[]) => {
    vi.mocked(createIssue).mockRejectedValue(new WorkError(code, { fields }));
    return (await addIssue(input)).refusal;
  };

  it("names the fields to look at", async () => {
    expect(await refuse("INVALID_INPUT", ["areaId"])).toMatchObject({ next: "stop", fields: ["areaId"] });
    expect(refresh).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("doesn't claim that nothing was saved when nobody can know", async () => {
    expect((await refuse("UNAVAILABLE"))?.message).toContain("may or may not have happened");
    expect(console.error).toHaveBeenCalledOnce();
  });

  it("leaves a mistake of ours to the error page and the log", async () => {
    vi.mocked(createIssue).mockRejectedValue(new TypeError("a bug"));
    await expect(addIssue(input)).rejects.toThrow("a bug");
  });
});

describe("saveIssue", () => {
  const issue = {
    key: "EV-9",
    version: 4,
    title: "Newer title",
    description: "",
    status: "DONE",
    priority: "NONE",
    type: { id: "t", name: "Bug" },
    area: { id: "a", name: "API" },
    project: null,
    assignee: null,
    labels: [],
    parent: null,
    blockedBy: [],
  } as unknown as IssueDetails;

  it("saves for the person who is signed in", async () => {
    vi.mocked(updateIssue).mockResolvedValue(issue);
    await expect(saveIssue("EV-9", { version: 3, title: "Mine" })).resolves.toMatchObject({
      saved: { version: 4, form: { title: "Newer title" } },
    });
    expect(updateIssue).toHaveBeenCalledExactlyOnceWith(actor, "EV-9", { version: 3, title: "Mine" });
  });

  it("brings the newer version when someone else was first", async () => {
    vi.mocked(updateIssue).mockRejectedValue(new WorkError("CHANGED_SINCE"));
    vi.mocked(getIssue).mockResolvedValue(issue);
    const answer = await saveIssue("EV-9", { version: 3, title: "Mine" });
    expect(answer).toMatchObject({
      refusal: { next: "reload" },
      newer: { version: 4, form: { title: "Newer title" } },
    });
  });

  it("still refuses in words when the newer version can't be read", async () => {
    vi.mocked(updateIssue).mockRejectedValue(new WorkError("CHANGED_SINCE"));
    vi.mocked(getIssue).mockRejectedValue(new WorkError("UNAVAILABLE"));
    expect((await saveIssue("EV-9", { version: 3 })).refusal?.message).toContain("Someone changed this");
  });

  it("takes only a text as the key", async () => {
    expect((await saveIssue({ evil: true } as unknown as string, { version: 3 })).refusal?.next).toBe("reload");
    expect(updateIssue).not.toHaveBeenCalled();
  });
});

describe("moveIssue", () => {
  const at = (status: string) => ({ status, version: 4 }) as unknown as IssueDetails;

  it("moves an issue that is still where the board shows it", async () => {
    vi.mocked(getIssue).mockResolvedValue(at("TODO"));
    vi.mocked(updateIssue).mockResolvedValue(at("DONE"));
    await expect(moveIssue("EV-9", { from: "TODO", to: "DONE" })).resolves.toEqual({ saved: null });
    expect(updateIssue).toHaveBeenCalledExactlyOnceWith(actor, "EV-9", { version: 4, status: "DONE" });
  });

  it("leaves one that someone else moved first", async () => {
    vi.mocked(getIssue).mockResolvedValue(at("IN_REVIEW"));
    expect((await moveIssue("EV-9", { from: "TODO", to: "DONE" })).refusal?.next).toBe("reload");
    expect(updateIssue).not.toHaveBeenCalled();
  });
});

describe("searchIssues", () => {
  it("sends the browser no more than a menu shows, and draws no page again", async () => {
    const found = { key: "EV-3", title: "Add a route", status: "TODO", priority: "HIGH" } as IssueSummary;
    vi.mocked(listIssues).mockResolvedValue({ issues: [found], nextCursor: null });
    expect(await searchIssues("route")).toEqual([{ key: "EV-3", title: "Add a route", status: "TODO" }]);
    expect(listIssues).toHaveBeenCalledExactlyOnceWith(actor, { search: "route", limit: 8 });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("answers null to someone without access, to a wrong value and in an outage", async () => {
    expect(await searchIssues({ not: "text" } as unknown as string)).toBeNull();
    vi.mocked(getWorkAccess).mockResolvedValueOnce({ status: "signed-out" });
    expect(await searchIssues("route")).toBeNull();
    expect(listIssues).not.toHaveBeenCalled();
    vi.mocked(listIssues).mockRejectedValue(new WorkError("UNAVAILABLE"));
    expect(await searchIssues("route")).toBeNull();
    expect(console.error).toHaveBeenCalledOnce();
  });
});
