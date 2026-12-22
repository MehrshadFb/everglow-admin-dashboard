import type { WorkErrorCode } from "@/features/work/work-error";

/** Why something wasn't saved, in words for the person who tried. */
export type Refusal = {
  message: string;
  /** "retry" when trying again can help, "reload" when the page shows something that is no longer so. */
  next: "retry" | "reload" | "stop";
  /** What it was about was deleted meanwhile. */
  isGone?: boolean;
  /** The values that were refused, by the tracker's own names. */
  fields: string[];
};

const refuse = (message: string, next: Refusal["next"] = "stop", fields: string[] = []): Refusal => ({
  message,
  next,
  fields,
});

/** For when the answer got lost: it may have been saved, so nobody should send something new again blindly. */
export const UNCERTAIN = refuse(
  "There was no clear answer, so this may or may not have happened. Nothing you wrote is lost. Check in a new tab before you try again.",
  "retry",
);

/** The person's own access, asked for again with every change. */
export const NOT_NOW = {
  "signed-out": refuse(
    "Your sign-in ended, so nothing was saved. Nothing you wrote is lost. Sign in again in a new tab, then save.",
    "retry",
  ),
  "no-access": refuse("Your account can’t use the issue tracker any more, so nothing was saved."),
  down: refuse(
    "The dashboard couldn’t check your access, so nothing was saved. Nothing you wrote is lost. Try again in a moment.",
    "retry",
  ),
};

/** Only an agent gets these, and it reads the WorkError's own words. */
const AGENT_STOPPED = refuse("This agent can’t use the issue tracker any more, so nothing was saved.");

const refusals: Record<Exclude<WorkErrorCode, "INVALID_INPUT">, Refusal> = {
  ALREADY_DONE: refuse("This was saved already.", "reload"),
  CHANGED_SINCE: refuse(
    "Someone changed this after you opened it, so nothing was saved. Reload to see what it says now.",
    "reload",
  ),
  KEY_EXPIRED: AGENT_STOPPED,
  KEY_REVOKED: AGENT_STOPPED,
  KEY_UNKNOWN: AGENT_STOPPED,
  NOT_CONFIRMED: AGENT_STOPPED,
  NOT_FOUND: { ...refuse("It isn’t there any more, so nothing was saved.", "reload"), isGone: true },
  NOT_YOURS: refuse("Only the person who wrote a comment can change or delete it."),
  NO_ACCESS: NOT_NOW["no-access"],
  OPEN_SUB_ISSUES: refuse("It still has open sub-issues. Close those first, then close this one.", "reload"),
  PARENT_CLOSED: refuse(
    "The issue it is part of is closed. Reopen that one first, or take this issue out of it.",
    "reload",
  ),
  PEOPLE_ONLY: refuse("Only a person can do this."),
  READ_ONLY: refuse("You can read issues but not change them."),
  NOT_CONFIGURED: refuse("The issue tracker isn’t set up here, so nothing was saved."),
  WOULD_LOOP: refuse(
    "These issues would wait for each other, so none could ever be finished. Choose another parent or blocker.",
    "stop",
    ["parentKey", "blockedByKeys"],
  ),
  SIMILAR_ISSUES: refuse("Open issues with a similar title exist, so nothing was saved."),
  TOO_MANY_CHANGES: AGENT_STOPPED,
  UNAVAILABLE: UNCERTAIN,
};

/** The tracker's refusal in words that say what to do now. */
export const describeRefusal = ({ code, fields }: { code: WorkErrorCode; fields: string[] }): Refusal =>
  code === "INVALID_INPUT"
    ? refuse("Something here can’t be saved. Look for the note under a field, then try again.", "stop", fields)
    : refusals[code];

const fieldHelp: Record<string, string> = {
  title: "Write a title of 1 to 200 characters.",
  description: "Make it shorter. At most 50,000 characters fit.",
  label: "Say where it runs, in 1 to 60 characters.",
  body: "Write something, in at most 20,000 characters.",
  typeId: "This type is no longer on the list. Choose another.",
  areaId: "Choose an area from the list.",
  projectId: "This project is no longer on the list. Choose another.",
  assigneeId: "This person can’t be given issues any more. Choose someone else.",
  labelIds: "One of these labels is no longer on the list. Take it away.",
  parentKey: "Write the key of an issue that exists, such as EV-412.",
  blockedByKeys: "Write the keys of up to 50 issues that exist, such as EV-412, EV-413.",
};

/** What to write under a field, when it is one of those that were refused. */
export const helpFor = (refusal: Refusal | null, field: string) =>
  refusal?.fields.includes(field) ? fieldHelp[field] : undefined;
