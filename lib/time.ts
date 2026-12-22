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

/** "Dec 17, 2026", or "Dec 17, 2026, 5:12 AM". Always with the year: reports are kept for one, and longer on hold. */
export const formatDate = (at: number, { style, timeZone }: { style: DateStyle; timeZone?: string }) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(style === "minute" && { hour: "numeric", minute: "2-digit" }),
  })
    .format(at)
    // Some versions put a narrow space before AM, which would differ between the server and the browser.
    .replace(/\u202f/g, " ");

/** The server's clock, for a page to count from. Read once per page, so every time on it agrees. */
export const serverNow = () => Date.now();
