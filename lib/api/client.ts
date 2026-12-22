import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api/api-error";
import { getAccessToken } from "@/lib/auth/auth0";
import { getEnv } from "@/lib/env";

const TIMEOUT_MS = 8_000;

/** Codes are capitals only, so nothing else a response says can end up in an error or a log. */
const errorEnvelope = z.object({ code: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/) });

type Answer = { status: number; retryAfter: number | null; body: unknown };

/** The two ways to get no answer. Never the original error: its cause can hold the request, token included. */
const noAnswer = (error: unknown) => {
  const timedOut = error instanceof Error && error.name === "TimeoutError";
  return new ApiError({ code: timedOut ? "TIMEOUT" : "UNREACHABLE", status: null });
};

/** Asks the Everglow API as the signed-in person. */
const request = async (path: string, { accept, signal }: { accept: string; signal: AbortSignal }) => {
  const token = await getAccessToken();
  if (!token) throw new ApiError({ code: "UNAUTHORIZED", status: 401 });

  try {
    return await fetch(new URL(path, getEnv().EVERGLOW_API_URL), {
      cache: "no-store",
      headers: { Accept: accept, Authorization: `Bearer ${token}` },
      // The API never redirects. Following one could carry the token somewhere else.
      redirect: "error",
      signal,
    });
  } catch (error) {
    throw noAnswer(error);
  }
};

const readRetryAfter = (response: Response) => {
  const seconds = Number(response.headers.get("retry-after") ?? Number.NaN);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : null;
};

const readAnswer = async (response: Response): Promise<Answer> => {
  try {
    const body = parseJson(await response.text());
    return { status: response.status, retryAfter: readRetryAfter(response), body };
  } catch (error) {
    throw noAnswer(error);
  }
};

const refusal = ({ status, retryAfter, body }: Answer) => {
  const failure = errorEnvelope.safeParse(body);
  return new ApiError({ code: failure.success ? failure.data.code : "UNEXPECTED_RESPONSE", status, retryAfter });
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
  const response = await request(path, { accept: "application/json", signal: AbortSignal.timeout(TIMEOUT_MS) });
  const answer = await readAnswer(response);
  if (!response.ok) throw refusal(answer);

  const result = z.object({ data: schema }).safeParse(answer.body);
  if (!result.success) throw new ApiError({ code: "UNEXPECTED_RESPONSE", status: answer.status });
  return result.data.data;
};

/** Opens a file from the Everglow API, to pass on while it arrives. Throws an ApiError when there is none. */
export const apiGetFile = async (path: string, signal: AbortSignal): Promise<Response> => {
  const response = await request(path, { accept: "*/*", signal });
  if (!response.ok) throw refusal(await readAnswer(response));
  return response;
};
