import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** What secret scanners look for: `.gitleaks.toml` has the same pattern. */
const PREFIX = "everglow_agent_";

const KEY = new RegExp(`^${PREFIX}[0-9a-f]{64}$`);

/** 256 random bits. Nobody guesses that, so a plain hash is enough to store and there is no salt to look up. */
export const makeAgentKey = () => `${PREFIX}${randomBytes(32).toString("hex")}`;

export const isAgentKey = (text: string) => KEY.test(text);

export const hashAgentKey = (key: string) => createHash("sha256").update(key).digest("hex");
