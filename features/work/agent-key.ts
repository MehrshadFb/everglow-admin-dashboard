import "server-only";
import { createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

/** What secret scanners look for: `.gitleaks.toml` has the same pattern. */
const PREFIX = "everglow_agent_";

const KEY = new RegExp(`^${PREFIX}([0-9a-f]{40})([0-9a-f]{24})$`);

/**
 * The end of a key, which only this dashboard can work out from its start. Its secret comes from the one for sessions,
 * with a label of its own, so neither says anything about the other.
 */
const proofOf = (random: string) => {
  const secret = hkdfSync("sha256", getEnv().AUTH0_SECRET, "", "everglow agent key", 32);
  return createHmac("sha256", new Uint8Array(secret)).update(random).digest("hex").slice(0, 24);
};

/** 160 random bits. Nobody guesses that, so a plain hash is enough to store and there is no salt to look up. */
export const makeAgentKey = () => {
  const random = randomBytes(20).toString("hex");
  return `${PREFIX}${random}${proofOf(random)}`;
};

/**
 * Whether this dashboard made it, without asking the database: otherwise anyone could keep that awake with made-up keys.
 * It says nothing about whether the key still works.
 */
export const isAgentKey = (text: string) => {
  const [, random, proof] = KEY.exec(text) ?? [];
  return (
    random !== undefined && proof !== undefined && timingSafeEqual(Buffer.from(proof), Buffer.from(proofOf(random)))
  );
};

export const hashAgentKey = (key: string) => createHash("sha256").update(key).digest("hex");
