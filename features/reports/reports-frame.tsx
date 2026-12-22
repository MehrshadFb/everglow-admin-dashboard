import type { ReactNode } from "react";
import { PageLink } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { PageHeader } from "@/components/ui/page-header";
import { PageStatus } from "@/components/ui/pagination";
import { SearchField } from "@/components/ui/search-field";
import { FilterLinks, TabLinks } from "@/components/ui/tab-links";
import { type ReportView, type Tab, viewHref } from "@/features/reports/report-view";
import { firstPage } from "@/lib/list-page";
import { readId } from "@/lib/read-id";

const about: Record<Tab, string> = {
  platform:
    "Yours to decide, oldest first. The goal is 24 hours in this queue. An intimate image has a legal limit of 48 hours from filing.",
  organizers:
    "Event organizers are handling these. Any report still open after 24 hours moves to the platform queue by itself.",
  closed:
    "Decided, or ended without a verdict. Closed reports and their evidence are deleted after one year, unless a hold is set.",
};

type ReportsFrameProps = {
  view: ReportView;
  /** What was searched for, as it was typed. */
  search: string | undefined;
  /** Says when the reports were loaded. */
  loadedAt: ReactNode;
  /** The reports. */
  children: ReactNode;
};

/** Everything on the reports page that the address alone decides, so that it is there before the reports are. */
export const ReportsFrame = ({ view, search, loadedAt, children }: ReportsFrameProps) => {
  const href = (change: Partial<ReportView>) => viewHref({ ...view, page: firstPage, ...change });
  const choice = <K extends keyof ReportView>(key: K, value: ReportView[K], label: string) => ({
    label,
    href: href({ [key]: value }),
    current: view[key] === value,
  });

  // With a right one, the page goes on to that report.
  const isWrongId = search ? !readId(search) : false;

  return (
    <>
      <PageHeader title="Reports" description="Photos, members and events that people on Everglow have reported." />
      <div className="flex flex-col gap-4">
        <TabLinks
          label="Queue"
          items={[
            choice("tab", "platform", "Platform"),
            choice("tab", "organizers", "Organizers"),
            choice("tab", "closed", "Closed"),
          ]}
        />
        <p className="text-pretty text-gray-900">{about[view.tab]}</p>
        <PageStatus page={view.page} />
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-[1_1_300px]">
            <SearchField
              action="/reports"
              name="id"
              label="Open a report by its ID"
              placeholder="Report ID"
              defaultValue={search}
              error={isWrongId ? "That isn’t a report ID. Copy the whole ID from the alert." : undefined}
            />
          </div>
          {loadedAt}
        </div>
        {view.tab === "closed" && (
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <FilterLinks
              label="Outcome"
              items={[
                choice("outcome", "upheld", "Upheld"),
                choice("outcome", "dismissed", "Dismissed"),
                choice("outcome", "no-verdict", "No Verdict"),
              ]}
            />
            <FilterLinks
              label="Closed In"
              items={[choice("closedIn", "platform", "Platform"), choice("closedIn", "organizers", "Organizers")]}
            />
          </div>
        )}
        {view.eventId && (
          <Note action={<PageLink href={href({ eventId: null })}>Show All Events</PageLink>}>
            Only reports from one event.
          </Note>
        )}
        {children}
      </div>
    </>
  );
};
