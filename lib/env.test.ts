import { describe, expect, it } from "vitest";
import { readEnv } from "@/lib/env";

const valid = {
  APP_BASE_URL: "https://admin.example.com",
  AUTH0_AUDIENCE: "https://api.example.com",
  AUTH0_CLIENT_ID: "client-id",
  AUTH0_CLIENT_SECRET: "client-secret",
  AUTH0_DOMAIN: "tenant.example.com",
  AUTH0_SECRET: "0".repeat(64),
  EVERGLOW_API_URL: "https://api.example.com",
};

describe("readEnv", () => {
  it("returns the variables when they are valid", () => {
    expect(readEnv(valid)).toEqual(valid);
  });

  it("allows plain http on your own machine", () => {
    const local = { ...valid, APP_BASE_URL: "http://localhost:3100", EVERGLOW_API_URL: "http://localhost:3000" };
    expect(readEnv(local)).toEqual(local);
  });

  it.each(Object.keys(valid))("names %s when it is missing or empty", (name) => {
    expect(() => readEnv({ ...valid, [name]: undefined })).toThrow(name);
    expect(() => readEnv({ ...valid, [name]: "" })).toThrow(name);
  });

  it.each([
    ["EVERGLOW_API_URL", "ftp://example.com"],
    ["EVERGLOW_API_URL", "http://api.example.com"],
    ["APP_BASE_URL", "http://admin.example.com"],
    ["APP_BASE_URL", "https://admin.example.com/panel"],
    ["AUTH0_DOMAIN", "https://tenant.example.com"],
    ["AUTH0_SECRET", "too-short"],
  ])("refuses %s when it is %s", (name, value) => {
    expect(() => readEnv({ ...valid, [name]: value })).toThrow(name);
  });

  it("never prints the bad value", () => {
    expect(() => readEnv({ ...valid, AUTH0_SECRET: "s3cret", EVERGLOW_API_URL: "s3cret" })).toThrow(/^(?!.*s3cret)/);
  });
});
