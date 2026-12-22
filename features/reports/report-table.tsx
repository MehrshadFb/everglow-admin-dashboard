import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Cell, RowHeader, Table, TableRow } from "@/components/ui/table";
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
  targetNouns,
} from "@/features/reports/describe-report";
import { ReportedAccount, reportedAccountId } from "@/features/reports/reported-account";
import { ReportedEvent } from "@/features/reports/reported-event";
import { ReportsAboutYou } from "@/features/reports/reports-about-you";
import { columnsOf, MIN_WIDTH } from "@/features/reports/report-table-skeleton";
import { type ReportView, type Tab, viewHref } from "@/features/reports/report-view";
import type { ReportListItem, ReportPage } from "@/lib/api/reports";
import { serverNow } from "@/lib/time";

const why = (report: ReportListItem, staffId: string) => {
  if (report.status !== "OPEN") return describeClosing(report, staffId);
  return report.queue === "ORGANIZERS" ? "With the event’s organizers." : describeEscalations(report)[0];
};

/** What a report is about, leading to the report, and who it names, leading to their account. */
const ReportTarget = ({ report }: { report: ReportListItem }) => {
  const target = describeTarget(report);
  const isSplit = reportedAccountId(report) !== null && report.targetType !== "EVENT";

  return (
    <span>
      {/* Never fetched ahead: opening a report is logged under the moderator's name. */}
      <Link
        href={`/reports/${report.id}`}
        prefetch={false}
        aria-label={isSplit ? target : undefined}
        className="font-medium wrap-anywhere hover:underline"
      >
        {isSplit ? targetNouns[report.targetType] : target}
      </Link>
      {isSplit && (
        <>
          {report.targetType === "PHOTO" ? " by " : " "}
          <ReportedAccount report={report} />
        </>
      )}
    </span>
  );
};

const ReportRow = ({ report, staffId, now }: { report: ReportListItem; staffId: string; now: number }) => (
  <TableRow>
    <RowHeader>
      <span className="flex flex-col items-start gap-1.5">
        <Badge tone={reasonTone(report)}>{reasonLabels[report.reason]}</Badge>
        <ReportTarget report={report} />
      </span>
    </RowHeader>
    <Cell>
      <ReportedEvent report={report} />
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

/** Reports leave the queue when they are closed, so a page that had some can be empty later. */
const nothingLeft = { title: "Nothing Left on This Page", description: "The pages before it may still have reports." };

const emptyOf = ({ tab, eventId, page }: ReportView) => {
  if (page.number > 1) return nothingLeft;
  // The note above the table has the way back to all events.
  return eventId ? { title: "No Reports Here", description: "This event has none in this list." } : empty[tab];
};

type ReportTableProps = { reports: Promise<ReportPage>; view: ReportView; staffId: string };

export const ReportTable = async ({ reports, view, staffId }: ReportTableProps) => {
  const { items, aboutCaller, nextCursor } = await reports;
  const now = serverNow();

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
        aboutCaller.length === 0 && <EmptyState {...emptyOf(view)} />
      )}
      <Pagination
        label="Report Pages"
        page={view.page}
        nextCursor={nextCursor}
        count={items.length}
        nouns={["report", "reports"]}
        hrefOf={(page) => viewHref({ ...view, page })}
      />
    </div>
  );
};
