import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api/api-error";
import { getAccessToken } from "@/lib/auth/auth0";
import { getEnv } from "@/lib/env";

const TIMEOUT_MS = 8_000;

/** Codes are capitals only, so nothing else a response says can end up in an error or a log. */
const errorEnvelope = z.object({ code: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/) });

const send = async (path: string, token: string): Promise<{ status: number; body: unknown }> => {
  try {
    const response = await fetch(new URL(path, getEnv().EVERGLOW_API_URL), {
      cache: "no-store",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      // The API never redirects. Following one could carry the token somewhere else.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await response.text();
    return { status: response.status, body: parseJson(text) };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new ApiError({ code: timedOut ? "TIMEOUT" : "UNREACHABLE", status: null });
  }
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Reads from the Everglow API as the signed-in person and checks the answer. Throws an ApiError for anything else. */
export const apiGet = async <T>(path: string, schema: z.ZodType<T>): Promise<T> => {
  const token = await getAccessToken();
  if (!token) throw new ApiError({ code: "UNAUTHORIZED", status: 401 });

  const { status, body } = await send(path, token);

  if (status < 200 || status > 299) {
    const failure = errorEnvelope.safeParse(body);
    throw new ApiError({ code: failure.success ? failure.data.code : "UNEXPECTED_RESPONSE", status });
  }

  const result = z.object({ data: schema }).safeParse(body);
  if (!result.success) throw new ApiError({ code: "UNEXPECTED_RESPONSE", status });
  return result.data.data;
};
