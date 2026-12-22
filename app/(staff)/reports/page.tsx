import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageLink } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { PageHeader } from "@/components/ui/page-header";
import { PageStatus } from "@/components/ui/pagination";
import { SearchField } from "@/components/ui/search-field";
import { FilterLinks, TabLinks } from "@/components/ui/tab-links";
import { ReportTable, ReportTableSkeleton } from "@/features/reports/report-table";
import { readReportId, readView, type ReportView, type Tab, viewHref } from "@/features/reports/report-view";
import { requireStaff } from "@/lib/auth/staff";
import { firstPage } from "@/lib/list-page";

export const metadata: Metadata = { title: "Reports" };

const about: Record<Tab, string> = {
  platform:
    "Yours to decide, oldest first. The goal is 24 hours in this queue. An intimate image has a legal limit of 48 hours from filing.",
  organizers:
    "Event organizers are handling these. Any report still open after 24 hours moves to the platform queue by itself.",
  closed:
    "Decided, or ended without a verdict. Closed reports and their evidence are deleted after one year, unless a hold is set.",
};

const ReportsPage = async ({ searchParams }: PageProps<"/reports">) => {
  const { id: staffId } = await requireStaff();
  const params = await searchParams;

  const search = typeof params.id === "string" ? params.id : undefined;
  const reportId = search && readReportId(search);
  if (reportId) redirect(`/reports/${reportId}`);

  const view = readView(params);
  const href = (change: Partial<ReportView>) => viewHref({ ...view, page: firstPage, ...change });
  const choice = <K extends keyof ReportView>(key: K, value: ReportView[K], label: string) => ({
    label,
    href: href({ [key]: value }),
    current: view[key] === value,
  });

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
        <SearchField
          action="/reports"
          name="id"
          label="Open a report by its ID"
          placeholder="Report ID"
          defaultValue={search}
          error={search && "That isn’t a report ID. Copy the whole ID from the alert."}
        />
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
        <PageStatus page={view.page} />
        {/* A new key for each view, so the old rows never stand under the new tab while it loads. */}
        <Suspense key={viewHref(view)} fallback={<ReportTableSkeleton tab={view.tab} />}>
          <ReportTable view={view} staffId={staffId} />
        </Suspense>
      </div>
    </>
  );
};

export default ReportsPage;
