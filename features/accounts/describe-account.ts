import type { Account } from "@/lib/api/accounts";

type Named = Pick<Account, "name" | "username">;

export const nameOf = ({ name }: Named) => name ?? "No Name Yet";

/** The line under the name. An account has neither until its owner has finished signing up. */
export const usernameOf = ({ username }: Named) => (username ? `@${username}` : "Hasn’t finished signing up");

/** Whether it is the account of the person looking. The API tells everyone else how many blocked it. */
export const isOwn = ({ blocksReceived }: Pick<Account, "blocksReceived">) => blocksReceived === null;

export const formatCount = (count: number) => count.toLocaleString("en-US");

const sentence = (count: number, what: string) => count > 0 && `${formatCount(count)} ${what}.`;

/** What became of the reports that weren't upheld: "1 still open. 1 dismissed." */
export const describeReports = ({ total, open, upheld, dismissed }: Account["reportsReceived"]) =>
  [
    sentence(open, "still open"),
    sentence(dismissed, "dismissed"),
    sentence(total - open - upheld - dismissed, "closed without a verdict"),
  ]
    .filter(Boolean)
    .join(" ");
