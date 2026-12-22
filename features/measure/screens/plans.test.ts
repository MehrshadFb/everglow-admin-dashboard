import { describe, expect, it, vi } from "vitest";
import { pickedWords } from "@/features/measure/screens/plans";

vi.mock("next/navigation", () => ({ useRouter: vi.fn(), usePathname: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiGet: vi.fn() }));

describe("pickedWords", () => {
  it("speaks of one event and of several", () => {
    expect(pickedWords(1, 30)).toBe("What hosts picked for the 1 event created in the last 30 days that still exists.");
    expect(pickedWords(12, 30)).toBe(
      "What hosts picked for the 12 events created in the last 30 days that still exist.",
    );
  });
});
