/** What can go wrong in the tracker, in words a person or an agent can act on. */
const MESSAGES = {
  CHANGED_SINCE: "Someone changed this after you opened it. Read it again, then save your change.",
  INVALID_INPUT: "Some of the values aren't allowed.",
  NOT_FOUND: "There is no such issue.",
  NO_ACCESS: "This person can't use the issue tracker.",
  READ_ONLY: "This agent may read issues but not change them.",
  NOT_CONFIGURED: "The issue tracker isn't set up here.",
  UNAVAILABLE: "The issue tracker can't be reached right now. Try again in a moment.",
};

export type WorkErrorCode = keyof typeof MESSAGES;

type WorkErrorOptions = ErrorOptions & {
  /** The names of the values that were refused, never the values. */
  fields?: string[];
};

/** A refusal or a failure of the tracker. It may reach the server log, so it never holds what someone wrote. */
export class WorkError extends Error {
  readonly code: WorkErrorCode;
  readonly fields: string[];

  constructor(code: WorkErrorCode, { fields = [], ...options }: WorkErrorOptions = {}) {
    super(fields.length ? `${MESSAGES[code]} (${fields.join(", ")})` : MESSAGES[code], options);
    this.name = "WorkError";
    this.code = code;
    this.fields = fields;
  }
}
