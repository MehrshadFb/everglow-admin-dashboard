import { describe, expect, it } from "vitest";
import { readEnv } from "@/lib/env";

describe("readEnv", () => {
  it("returns the variables when they are valid", () => {
    expect(readEnv({ EVERGLOW_API_URL: "http://localhost:3000" })).toEqual({
      EVERGLOW_API_URL: "http://localhost:3000",
    });
  });

  it.each([undefined, "", "ftp://example.com"])("names the variable when it is %o", (value) => {
    expect(() => readEnv({ EVERGLOW_API_URL: value })).toThrow("EVERGLOW_API_URL");
  });

  it("never prints the bad value", () => {
    expect(() => readEnv({ EVERGLOW_API_URL: "s3cret" })).toThrow(/^(?!.*s3cret)/);
  });
});
