// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getReport, listReports } from "@/lib/api/reports";
import { sampleReport } from "@/testing/sample-report";

vi.mock("@/lib/auth/auth0", () => ({ getAccessToken: async () => "token" }));
vi.mock("@/lib/env", () => ({ getEnv: () => ({ EVERGLOW_API_URL: "https://api.example.com" }) }));

const fetchMock = vi.fn<typeof fetch>();
const answer = (data: unknown) => fetchMock.mockResolvedValue(Response.json({ data, meta: {} }));
const asked = () => String(fetchMock.mock.calls[0]![0]);

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("getReport", () => {
  it("asks for that report and returns it", async () => {
    const report = sampleReport();
    answer(report);
    await expect(getReport(report.id)).resolves.toEqual(report);
    expect(asked()).toBe(`https://api.example.com/api/v2/admin/reports/${report.id}`);
  });

  it("still opens a report whose explanation is newer than this dashboard", async () => {
    answer({ ...sampleReport(), escalationReasons: ["INTIMATE_IMAGE", "SOMETHING_NEW"], closedReason: "ALSO_NEW" });
    await expect(getReport(sampleReport().id)).resolves.toMatchObject({
      escalationReasons: ["INTIMATE_IMAGE", "UNKNOWN"],
      closedReason: "UNKNOWN",
    });
  });

  it("doesn't take a missing number of photos for none", async () => {
    answer({ ...sampleReport(), photosDeletedIfDismissed: undefined });
    await expect(getReport(sampleReport().id)).resolves.toMatchObject({ photosDeletedIfDismissed: null });
  });

  it.each(["reason", "status", "targetType", "queue"])("refuses a %s it doesn't know", async (field) => {
    answer({ ...sampleReport(), [field]: "SOMETHING_NEW" });
    await expect(getReport(sampleReport().id)).rejects.toMatchObject({ code: "UNEXPECTED_RESPONSE" });
  });
});

describe("listReports", () => {
  it("asks with the filters and returns the page", async () => {
    const page = { items: [], aboutCaller: [], nextCursor: "next" };
    answer(page);
    await expect(
      listReports({ queue: ["ORGANIZERS"], status: ["ACTIONED", "DISMISSED"], cursor: "abc" }),
    ).resolves.toEqual(page);
    expect(asked()).toBe(
      "https://api.example.com/api/v2/admin/reports?queue=ORGANIZERS&status=ACTIONED&status=DISMISSED&cursor=abc",
    );
  });
});
