import { z } from "zod";
import type { ReportFilters } from "@/lib/api/reports";
import { cursorOf, type ListPage, readPage, writePage } from "@/lib/list-page";

const outcomes = { upheld: "ACTIONED", dismissed: "DISMISSED", "no-verdict": "TARGET_GONE" } as const;
const queues = { platform: "PLATFORM", organizers: "ORGANIZERS" } as const;

export type Tab = "platform" | "organizers" | "closed";
export type Outcome = keyof typeof outcomes;

/** What the address asks for. */
export type ReportView = {
  tab: Tab;
  /** The Closed tab only. The API filters by one status and one queue at a time, so there is always one of each. */
  outcome: Outcome;
  closedIn: keyof typeof queues;
  /** Only this event's reports. */
  eventId: string | null;
  page: ListPage;
};

/** Anyone can write anything in the address, so whatever isn't known is left out. */
const viewSchema = z.object({
  tab: z.enum(["platform", "organizers", "closed"]).catch("platform"),
  outcome: z.enum(["upheld", "dismissed", "no-verdict"]).catch("upheld"),
  closedIn: z.enum(["platform", "organizers"]).catch("platform"),
  eventId: z.uuid().nullable().catch(null),
});

type SearchParams = Record<string, string | string[] | undefined>;

export const readView = ({ tab, outcome, queue, event, ...rest }: SearchParams): ReportView => ({
  ...viewSchema.parse({ tab, outcome, closedIn: queue, eventId: event }),
  page: readPage(rest),
});

/** The address of a view. Changing any filter starts at the first page again, since a cursor belongs to one list. */
export const viewHref = ({ tab, outcome, closedIn, eventId, page }: ReportView) => {
  const params = new URLSearchParams();
  if (tab !== "platform") params.set("tab", tab);
  if (tab === "closed") {
    params.set("outcome", outcome);
    params.set("queue", closedIn);
  }
  if (eventId) params.set("event", eventId);
  writePage(params, page);
  return params.size ? `/reports?${params}` : "/reports";
};

/** What to ask the API for. A filter it gains later is added here and in ReportView. */
export const viewFilters = ({ tab, outcome, closedIn, eventId, page }: ReportView): ReportFilters => ({
  queue: queues[tab === "closed" ? closedIn : tab],
  status: tab === "closed" ? outcomes[outcome] : "OPEN",
  eventId: eventId ?? undefined,
  cursor: cursorOf(page) ?? undefined,
});

/** The report id someone searched for, or null when it isn't one. */
export const readReportId = (value: string): string | null => {
  const result = z.uuid().safeParse(value.trim().toLowerCase());
  return result.success ? result.data : null;
};
