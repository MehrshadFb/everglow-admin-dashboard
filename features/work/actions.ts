"use server";

import { refresh } from "next/cache";
import type { Actor } from "@/features/work/access";
import { createIssue } from "@/features/work/create-issue";
import { describeRefusal, NOT_NOW, type Refusal } from "@/features/work/refusals";
import { getWorkAccess } from "@/features/work/work-access";
import { WorkError } from "@/features/work/work-error";
import { ApiError } from "@/lib/api/api-error";

export type Answer<T> = { saved: T; refusal?: undefined } | { refusal: Refusal };

/** Never redirects, unlike a page: someone is writing, and leaving would take their text away. */
const whoAsks = async (): Promise<Actor | Refusal> => {
  try {
    const access = await getWorkAccess();
    return access.status === "in" ? access.actor : NOT_NOW[access.status];
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return NOT_NOW.down;
  }
};

/**
 * Anyone can call these with anything: a browser sends the values. So each asks again who this is, and the tracker's own
 * functions check every value and whether this person may do it. The guard has already refused a request from another
 * site or without a session.
 */
const run = async <T>(change: (actor: Actor) => Promise<T>): Promise<Answer<T>> => {
  const actor = await whoAsks();
  if ("message" in actor) return { refusal: actor };

  try {
    const saved = await change(actor);
    // Shows the page as it is now, together with the answer.
    refresh();
    return { saved };
  } catch (error) {
    if (!(error instanceof WorkError)) throw error;
    // A refusal is an everyday answer. An outage belongs in the log, and the message never holds what was written.
    if (error.code === "UNAVAILABLE") console.error(error.message);
    return { refusal: describeRefusal(error) };
  }
};

/** The new issue's key. */
export const addIssue = async (input: Parameters<typeof createIssue>[1]): Promise<Answer<string>> =>
  run(async (actor) => (await createIssue(actor, input)).key);
