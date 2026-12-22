import "server-only";
import { headers } from "next/headers";

/**
 * Whether this page is only drawn because an action was called on it. Next.js does that after every action here, also
 * after one that asks for nothing, because each request renews the session's cookie.
 */
export const isAfterAction = async () => (await headers()).has("next-action");
