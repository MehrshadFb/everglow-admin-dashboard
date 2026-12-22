import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReportDetails } from "@/features/reports/report-details";
import { ReportTable } from "@/features/reports/report-table";
import { readView } from "@/features/reports/report-view";
import { sampleReport } from "@/testing/sample-report";

afterEach(cleanup);

const { reportedUserId, reporterId, evidence } = sampleReport();
const reported = `/accounts/${reportedUserId}`;
const reporter = `/accounts/${reporterId}`;

const show = (changes: Parameters<typeof sampleReport>[0] = {}, staffId = "someone-else") =>
  render(<ReportDetails report={sampleReport(changes)} staffId={staffId} />);
const accounts = () =>
  screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"))
    .filter((href) => href?.startsWith("/accounts/"));
const copyButtons = () => screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"));

describe("the people in a report's details", () => {
  it("leads to who added the photo and who reported it, and still copies their IDs", () => {
    show();
    expect(accounts()).toEqual([reported, reported, reporter]);
    expect(screen.getByRole("link", { name: "@petra.lund" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Reporter’s Account b000…0001" })).toBeDefined();
    expect(copyButtons()).toEqual(["Copy Account ID", "Copy Reporter’s Account ID", "Copy Report ID"]);
  });

  it("has no link to a deleted account, whose ID and name a held report keeps", () => {
    show({ reportedUserId: null, reporterId: null });
    expect(accounts()).toEqual([]);
    expect(screen.getByText("@petra.lund (deleted)")).toBeDefined();
    expect(screen.getByText("A deleted account")).toBeDefined();
  });

  it.each([
    ["names them", {}],
    ["is about their photo", { reportedUserId: null }],
  ])("doesn't lead a moderator to who filed a report that %s", (_name, changes) => {
    show(changes, reportedUserId!);
    expect(accounts()).not.toContain(reporter);
  });

  it("doesn't lead to who reported an event, since the moderator may organize it", () => {
    show({ targetType: "EVENT", reportedUserId: null, photoId: null });
    expect(accounts()).toEqual([reported, reported]);
  });

  it("has no link to who set a cover once their username is gone with their account", () => {
    show({ targetType: "EVENT", reportedUserId: null, evidence: { ...evidence!, subjectUsername: null } });
    expect(accounts()).toEqual([]);
  });
});

describe("the people in the list of reports", () => {
  const list = async (changes: Parameters<typeof sampleReport>[0]) => {
    const reports = Promise.resolve({ items: [sampleReport(changes)], aboutCaller: [], nextCursor: null });
    render(await ReportTable({ reports, view: readView({}), staffId: "someone-else" }));
    return screen.getByRole("rowheader");
  };

  it.each([
    ["a photo", {}, "Photo by @petra.lund"],
    ["a member", { targetType: "MEMBER", photoId: null }, "Member @petra.lund"],
  ] as const)("leads from %s to the report, and from the name to the account", async (_name, changes, text) => {
    expect((await list(changes)).textContent).toContain(text);
    expect(screen.getByRole("link", { name: text }).getAttribute("href")).toBe(`/reports/${sampleReport().id}`);
    expect(screen.getByRole("link", { name: "@petra.lund" }).getAttribute("href")).toBe(reported);
  });

  it("only leads to the report once the account is deleted", async () => {
    await list({ reportedUserId: null, evidence: { ...evidence!, subjectUsername: null } });
    expect(screen.getByRole("link", { name: "Photo by a deleted account" })).toBeDefined();
    expect(accounts()).toEqual([]);
  });
});
