import { describe, expect, it } from "vitest";
import { readReportId, readView, viewFilters, viewHref } from "@/features/reports/report-view";

const EVENT = "e0000000-0000-4000-8000-000000000001";
const read = (address: string) =>
  readView(Object.fromEntries(new URL(address, "https://example.com").searchParams.entries()));

describe("the address of a view", () => {
  it.each([
    ["/reports", { queue: "PLATFORM", status: "OPEN" }],
    ["/reports?tab=organizers", { queue: "ORGANIZERS", status: "OPEN" }],
    ["/reports?tab=closed&outcome=no-verdict&queue=organizers", { queue: "ORGANIZERS", status: "TARGET_GONE" }],
    [
      `/reports?event=${EVENT}&page=2&after=abc%3D`,
      { queue: "PLATFORM", status: "OPEN", eventId: EVENT, cursor: "abc=" },
    ],
  ])("%s asks the API for that, and leads back to itself", (address, filters) => {
    expect(viewFilters(read(address))).toEqual({ eventId: undefined, cursor: undefined, ...filters });
    expect(viewHref(read(address))).toBe(address);
  });

  it("ignores what it doesn't know", () => {
    expect(read(`/reports?tab=all&outcome=x&queue=y&event=${"9".repeat(36)}&after=${"c".repeat(256)}`)).toEqual(
      read("/reports"),
    );
    expect(readView({ tab: ["closed", "organizers"] })).toEqual(read("/reports"));
  });
});

describe("readReportId", () => {
  it("takes an ID as people paste it", () => {
    expect(readReportId(` ${EVENT.toUpperCase()}\n`)).toBe(EVENT);
  });

  it.each(["", "e0000000", `${EVENT}/evidence`, `../${EVENT}`])("refuses %j", (value) => {
    expect(readReportId(value)).toBeNull();
  });
});
