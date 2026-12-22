// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEvent } from "@/lib/api/events";
import { sampleOpenEvent } from "@/testing/sample-event";

vi.mock("@/lib/auth/auth0", () => ({ getAccessToken: async () => "token" }));
vi.mock("@/lib/env", () => ({ getEnv: () => ({ EVERGLOW_API_URL: "https://api.example.com" }) }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("getEvent", () => {
  it.each([["2026-12-28T04:59:59.999Z"], [null], [undefined]])(
    "keeps a closing date of %s after a restore as it is, so a missing one isn't read as never",
    async (galleryClosesAtOnceRestored) => {
      const event = sampleOpenEvent({ galleryClosesAtOnceRestored });
      fetchMock.mockResolvedValue(Response.json({ data: event, meta: {} }));
      const { galleryClosesAtOnceRestored: read } = await getEvent(event.id);
      expect(read).toBe(galleryClosesAtOnceRestored);
    },
  );
});
