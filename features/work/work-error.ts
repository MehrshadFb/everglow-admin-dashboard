/** What can go wrong in the tracker, in words a person or an agent can act on. */
const MESSAGES = {
  NO_ACCESS: "This person can't use the issue tracker.",
  READ_ONLY: "This agent may read issues but not change them.",
  NOT_CONFIGURED: "The issue tracker isn't set up here.",
  UNAVAILABLE: "The issue tracker can't be reached right now. Try again in a moment.",
};

export type WorkErrorCode = keyof typeof MESSAGES;

/** A refusal or a failure of the tracker. It may reach the server log, so it never holds what someone wrote. */
export class WorkError extends Error {
  readonly code: WorkErrorCode;

  constructor(code: WorkErrorCode, options?: ErrorOptions) {
    super(MESSAGES[code], options);
    this.name = "WorkError";
    this.code = code;
  }
}
