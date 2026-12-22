import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Cell, type Column, RowHeader, Table, TableRow, TableSkeleton } from "@/components/ui/table";
import { DateTime, TimeAgo, TimeLeft } from "@/components/ui/time";
import {
  deadlineOf,
  describeClosing,
  describeEscalations,
  describeOutcome,
  describeTarget,
  isModeratorsOnly,
  reasonLabels,
  reasonTone,
} from "@/features/reports/describe-report";
import { ReportsAboutYou } from "@/features/reports/reports-about-you";
import { type ReportView, type Tab, viewFilters, viewHref } from "@/features/reports/report-view";
import { listReports, type ReportListItem } from "@/lib/api/reports";
import { serverNow } from "@/lib/time";

const MIN_WIDTH = "min-w-235";

const columns = ([why, when, time]: [string, string, string]): Column[] => [
  { label: "Report", width: "w-[27%]" },
  { label: "Event", width: "w-[20%]" },
  { label: why, width: "w-[28%]" },
  { label: when, width: "w-[13%]" },
  { label: time, width: "w-[12%]", align: "right" },
];

const columnsOf: Record<Tab, Column[]> = {
  platform: columns(["Why It’s Here", "Filed", "Time Left"]),
  organizers: columns(["Why It’s Here", "Filed", "Moves to You In"]),
  closed: columns(["What Happened", "Closed", "Outcome"]),
};

const why = (report: ReportListItem, staffId: string) => {
  if (report.status !== "OPEN") return describeClosing(report, staffId);
  return report.queue === "ORGANIZERS" ? "With the event’s organizers." : describeEscalations(report)[0];
};

const ReportRow = ({ report, staffId, now }: { report: ReportListItem; staffId: string; now: number }) => (
  <TableRow>
    <RowHeader>
      <span className="flex flex-col items-start gap-1.5">
        <Badge tone={reasonTone(report)}>{reasonLabels[report.reason]}</Badge>
        {/* Never fetched ahead: opening a report is logged under the moderator's name. */}
        <Link href={`/reports/${report.id}`} prefetch={false} className="font-medium wrap-anywhere hover:underline">
          {describeTarget(report)}
        </Link>
      </span>
    </RowHeader>
    <Cell>
      <span className="wrap-anywhere">{report.eventTitle}</span>
    </Cell>
    <Cell muted>{why(report, staffId)}</Cell>
    {report.status === "OPEN" ? (
      <>
        <Cell muted>
          <TimeAgo at={report.createdAt} now={now} />
        </Cell>
        <Cell align="right">
          <TimeLeft at={deadlineOf(report)} now={now} urgent={isModeratorsOnly(report.reason)} />
        </Cell>
      </>
    ) : (
      <>
        <Cell muted>{report.resolvedAt && <DateTime at={report.resolvedAt} style="date" />}</Cell>
        <Cell align="right">
          <span className="font-medium">{describeOutcome(report.status)}</span>
        </Cell>
      </>
    )}
  </TableRow>
);

const empty: Record<Tab, { title: string; description: string }> = {
  platform: { title: "Nothing to Decide", description: "No open report is waiting for a moderator." },
  organizers: { title: "Nothing With Organizers", description: "No event’s organizers have an open report." },
  closed: { title: "No Reports", description: "No closed report has this outcome in this queue." },
};

type ReportTableProps = { view: ReportView; staffId: string };

export const ReportTable = async ({ view, staffId }: ReportTableProps) => {
  const { items, aboutCaller, nextCursor } = await listReports(viewFilters(view));
  const now = serverNow();
  const isWholeList = !view.cursor && !nextCursor;

  return (
    <div className="flex flex-col gap-4">
      <ReportsAboutYou reports={aboutCaller} now={now} />
      {items.length > 0 ? (
        <Table label="Reports" columns={columnsOf[view.tab]} minWidth={MIN_WIDTH}>
          {items.map((report) => (
            <ReportRow key={report.id} report={report} staffId={staffId} now={now} />
          ))}
        </Table>
      ) : (
        aboutCaller.length === 0 && (
          <EmptyState
            {...(view.cursor ? { title: "No More Reports", description: "That was the last page." } : empty[view.tab])}
          >
            {view.eventId && (
              <PageLink href={viewHref({ ...view, eventId: null, cursor: null })}>Show All Events</PageLink>
            )}
          </EmptyState>
        )
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-gray-900">
          {items.length > 0 &&
            `${items.length} ${items.length === 1 ? "report" : "reports"}${isWholeList ? "" : " on this page"}`}
        </p>
        <div className="flex gap-2">
          {view.cursor && <PageLink href={viewHref({ ...view, cursor: null })}>First Page</PageLink>}
          {nextCursor && <PageLink href={viewHref({ ...view, cursor: nextCursor })}>Next Page</PageLink>}
        </div>
      </div>
    </div>
  );
};

export const ReportTableSkeleton = ({ tab }: { tab: Tab }) => (
  <TableSkeleton label="Reports" columns={columnsOf[tab]} minWidth={MIN_WIDTH} />
);
