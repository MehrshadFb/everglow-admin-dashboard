export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Hours up to two days, because deadlines here are counted in hours. Always rounded down. */
const inWords = (ms: number) => {
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min`;
  if (ms < 2 * DAY) return `${Math.floor(ms / HOUR)}h`;
  return `${Math.floor(ms / DAY)} days`;
};

/** "39h ago". */
export const formatAgo = (at: number, now: number) => (now - at < MINUTE ? "Just now" : `${inWords(now - at)} ago`);

/** "9h", or "3h over" once it has passed. */
export const formatLeft = (until: number, now: number) => {
  const left = until - now;
  if (Math.abs(left) < MINUTE) return left < 0 ? "Just over" : "Under 1 min";
  return left < 0 ? `${inWords(-left)} over` : inWords(left);
};

/** "in 7 days", for something that is only good to know. */
export const formatUntil = (at: number, now: number) => {
  if (at <= now) return "now";
  return at - now < MINUTE ? "in under 1 min" : `in ${inWords(at - now)}`;
};

export type DateStyle = "date" | "minute";

/**
 * "Dec 17, 2026", or "Dec 17, 2026, 5:12 AM". Always with the year: reports are kept for one, and longer on hold.
 *
 * The date and the time are written apart, because browsers join them differently: Safari says "Dec 17, 2026 at 5:12 AM".
 * React throws away a part of the page whose text isn't the same as the server's.
 */
export const formatDate = (at: number, { style, timeZone }: { style: DateStyle; timeZone?: string }) => {
  const date = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric", year: "numeric" }).format(
    at,
  );
  if (style === "date") return date;

  const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(at);
  // Some versions put a narrow space before AM.
  return `${date}, ${time.replace(/\u202f/g, " ")}`;
};

/** The server's clock, for a page to count from. Read once per page, so every time on it agrees. */
export const serverNow = () => Date.now();
