import { describe, expect, it } from "vitest";
import { describePerson, suspensionOf } from "@/features/accounts/account-changes";
import { sampleOpenAccount } from "@/testing/sample-account";

const { events } = sampleOpenAccount();
const [own] = events.items;
const says = (items: typeof events.items, nextCursor: string | null = null) =>
  suspensionOf(sampleOpenAccount({ events: { items, nextCursor } })).join(" ");

describe("describePerson", () => {
  it.each([
    [{}, "Petra Lund (@petra.lund)"],
    [{ name: null }, "@petra.lund"],
    [{ name: null, username: null }, "An account that hasn’t finished signing up"],
  ])("names whoever it is as well as it can", (changes, expected) => {
    expect(describePerson(sampleOpenAccount(changes))).toBe(expected);
  });
});

describe("suspensionOf", () => {
  it("counts the events that may be suspended too", () => {
    expect(says(events.items)).toContain("They organize 1 event.");
    expect(says([own!, { ...own!, eventId: "2" }])).toContain("They organize 2 events.");
  });

  it("says nothing about events when there are none to suspend", () => {
    expect(says([])).not.toMatch(/organize|nobody else/);
    expect(says([{ ...own!, status: "SUSPENDED" }])).not.toMatch(/organize|nobody else/);
  });

  it("doesn't count when the page has only some of their events", () => {
    expect(says(events.items, "next")).toContain("Events that nobody else can run are suspended too");
  });
});
