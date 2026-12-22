import { describe, expect, it } from "vitest";
import { csvOf } from "@/features/measure/csv";

describe("csvOf", () => {
  it("leaves a missing number empty and keeps a zero", () => {
    expect(
      csvOf(
        ["Day", "Accounts"],
        [
          ["2026-12-19", null],
          ["2026-12-20", 0],
        ],
      ),
    ).toBe("Day,Accounts\r\n2026-12-19,\r\n2026-12-20,0\r\n");
  });

  it("quotes what would break a row", () => {
    expect(csvOf(['A, "B"'], [])).toBe('"A, ""B"""\r\n');
  });
});
