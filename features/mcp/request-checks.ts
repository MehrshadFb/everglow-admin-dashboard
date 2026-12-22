import "server-only";
import { hashAgentKey } from "@/features/work/agent-key";
import { getEnv } from "@/lib/env";

/** The longest description is 50,000 characters, and written as JSON none of them takes more than this. */
export const MAX_BODY_BYTES = 512 * 1024;

/** For one key on one server. With several servers it is that many times more: it stops a loop, it isn't a quota. */
export const REQUESTS_PER_MINUTE = 120;

/** A refusal before any tool. JSON-RPC, without an id because nothing was read yet. */
export const refuseRequest = (status: number, message: string, headers: HeadersInit = {}) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message } }, { status, headers });

/** An answer that means the key is no good. It says so in plain words, because this is all a person gets to see. */
export const refuseKey = (message: string) =>
  refuseRequest(401, message, { "WWW-Authenticate": 'Bearer error="invalid_token"' });

/**
 * Agents aren't browsers and name no Origin, so a page of another site has no business here. The Host has to be ours,
 * or a site could point its own name at a server on someone's machine.
 */
export const isForUs = ({ headers }: Request) => {
  const { host, origin } = new URL(getEnv().APP_BASE_URL);
  return headers.get("host") === host && (headers.get("origin") ?? origin) === origin;
};

export const readKey = ({ headers }: Request) => /^Bearer +(\S+)$/i.exec(headers.get("authorization") ?? "")?.[1];

const MINUTE = 60_000;
let windowStart = 0;
const seen = new Map<string, number>();

/** Counts before the database is asked anything, so a loop doesn't keep it awake. Forgets everything each minute. */
export const isTooFast = (key: string, now = Date.now()) => {
  if (now - windowStart >= MINUTE) {
    windowStart = now;
    seen.clear();
  }
  const hash = hashAgentKey(key);
  const count = (seen.get(hash) ?? 0) + 1;
  seen.set(hash, count);
  return count > REQUESTS_PER_MINUTE;
};
