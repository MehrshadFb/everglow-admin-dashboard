import { describe, expect, it, vi } from "vitest";
import { arrivalWords, compareInvites } from "@/features/measure/screens/event-quality";

vi.mock("next/navigation", () => ({ useRouter: vi.fn(), usePathname: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiGet: vi.fn() }));

describe("compareInvites", () => {
  it.each([
    [
      { galleries: 96, live: 68 },
      { galleries: 34, live: 8 },
      "Events with an early first guest came alive 3 times as often as those with a late one, or none.",
      true,
    ],
    [
      { galleries: 96, live: 48 },
      { galleries: 34, live: 17 },
      "Events with an early first guest came alive about as often as those with a late one, or none.",
      false,
    ],
    [
      { galleries: 100, live: 25 },
      { galleries: 40, live: 20 },
      "Events with an early first guest came alive 0.5 times as often as those with a late one, or none.",
      false,
    ],
    [
      { galleries: 96, live: 48 },
      { galleries: 34, live: 0 },
      "None of the events with a late first guest, or without one, did.",
      true,
    ],
    [{ galleries: 3, live: 3 }, { galleries: 34, live: 8 }, "It’s too early to compare the rows.", false],
  ])("compares %o with %o", (early, late, words, isEarlyHigher) => {
    expect(compareInvites(early, late)).toEqual({ words, isEarlyHigher });
  });
});

describe("arrivalWords", () => {
  it("says when most photos are in, and until when a reminder makes sense", () => {
    expect(arrivalWords([460, 210, 90, 60, 40, 30, 30, 20, 60])).toEqual({
      howToRead: "67% arrive in the first 2 days, and 90% by day 7.",
      whatToDo: "Send any reminder by day 7. At most 10% of the photos arrive later.",
    });
  });

  it("gives no advice from a few photos", () => {
    expect(arrivalWords([4, 0, 3]).whatToDo).toBeUndefined();
  });
});
