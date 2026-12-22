"use server";

import { refresh } from "next/cache";
import type { Actor } from "@/features/work/access";
import { connectAgent, type ConnectAgentInput, revokeAgent } from "@/features/work/agent-connections";
import { addComment, deleteComment, editComment } from "@/features/work/comments";
import { createIssue } from "@/features/work/create-issue";
import { type EditableIssue, toEditable } from "@/features/work/editable-issue";
import type { IssueStatus } from "@/features/work/generated/enums";
import { getIssue } from "@/features/work/get-issue";
import type { IssueLink } from "@/features/work/issue-shape";
import { listIssues } from "@/features/work/list-issues";
import { describeRefusal, NOT_NOW, type Refusal } from "@/features/work/refusals";
import { updateIssue, type UpdateIssueInput } from "@/features/work/update-issue";
import { getWorkAccess } from "@/features/work/work-access";
import { WorkError } from "@/features/work/work-error";
import { ApiError } from "@/lib/api/api-error";

export type Answer<T> =
  | { saved: T; refusal?: undefined }
  | { refusal: Refusal; /** With "someone changed this": how it is now. */ newer?: EditableIssue };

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
const run = async <T>(
  change: (actor: Actor) => Promise<T>,
  readNewer?: (actor: Actor) => Promise<EditableIssue>,
): Promise<Answer<T>> => {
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
    const refusal = describeRefusal(error);
    if (error.code !== "CHANGED_SINCE" || !readNewer) return { refusal };
    // Without the newer version the refusal still says what to do.
    return { refusal, newer: await readNewer(actor).catch(() => undefined) };
  }
};

/** The new issue's key. */
export const addIssue = async (input: Parameters<typeof createIssue>[1]): Promise<Answer<string>> =>
  run(async (actor) => (await createIssue(actor, input)).key);

const requireText = (value: unknown) => {
  if (typeof value !== "string") throw new WorkError("NOT_FOUND");
  return value;
};

/** Saves the fields that are named, if the issue is still at this version. Answers with the issue as it is then. */
export const saveIssue = async (key: string, input: UpdateIssueInput): Promise<Answer<EditableIssue>> =>
  run(
    async (actor) => toEditable(await updateIssue(actor, requireText(key), input)),
    async (actor) => toEditable(await getIssue(actor, key)),
  );

/** The issues that match, for choosing one. Null when nobody could look. */
export const searchIssues = async (search: string): Promise<IssueLink[] | null> => {
  const actor = await whoAsks();
  if ("message" in actor) return null;
  try {
    const { issues } = await listIssues(actor, { search: requireText(search), limit: 8 });
    return issues.map(({ key, title, status }) => ({ key, title, status }));
  } catch (error) {
    if (!(error instanceof WorkError)) throw error;
    if (error.code === "UNAVAILABLE") console.error(error.message);
    return null;
  }
};

/** Changes the status from a place that shows no version, such as the board: only if it is still the one shown there. */
export const moveIssue = async (key: string, { from, to }: { from: IssueStatus; to: IssueStatus }) =>
  run(async (actor) => {
    const { status, version } = await getIssue(actor, requireText(key));
    if (status !== from) throw new WorkError("CHANGED_SINCE");
    await updateIssue(actor, key, { version, status: to });
    return null;
  });

export const sendComment = async (key: string, body: string): Promise<Answer<null>> =>
  run(async (actor) => {
    await addComment(actor, requireText(key), { body });
    return null;
  });

/** A comment, and the version of it the person was looking at. */
type CommentAt = { id: string; version: number };

/** Answers with the comment's new version. */
export const changeComment = async (at: CommentAt, body: string): Promise<Answer<number>> =>
  run(async (actor) => (await editComment(actor, at.id, { version: at.version, body })).version);

export const removeComment = async (at: CommentAt): Promise<Answer<null>> =>
  run(async (actor) => {
    await deleteComment(actor, at.id, { version: at.version });
    return null;
  });

/** Lets an agent act for whoever asks. Answers with its key, which can't be read again. */
export const connectOwnAgent = async (input: ConnectAgentInput): Promise<Answer<string>> =>
  run(async (actor) => (await connectAgent(actor, input)).key);

/** Stops an agent at once: one of your own, or anyone's when you are staff. */
export const stopAgent = async (connectionId: string): Promise<Answer<null>> =>
  run(async (actor) => {
    await revokeAgent(actor, connectionId);
    return null;
  });
