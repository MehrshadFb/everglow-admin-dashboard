import type { AccountListItem } from "@/lib/api/accounts";

/** A made-up account for tests: in four events, reported three times, and active. */
export const sampleAccount = (changes: Partial<AccountListItem> = {}): AccountListItem => ({
  id: "a0000000-0000-4000-8000-000000000001",
  name: "Petra Lund",
  username: "petra.lund",
  createdAt: "2026-03-08T15:00:00.000Z",
  suspendedAt: null,
  deletionStartedAt: null,
  eventCount: 4,
  reportsReceivedCount: 3,
  ...changes,
});
