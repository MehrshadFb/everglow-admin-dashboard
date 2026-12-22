import Link from "next/link";
import { Suspense } from "react";
import { PageLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Note } from "@/components/ui/note";
import { Cell, type Column, RowHeader, Table, TableRow, TableSkeleton } from "@/components/ui/table";
import { TimeAgo } from "@/components/ui/time";
import { describeTarget, reasonLabels } from "@/features/reports/describe-report";
import { ApiError } from "@/lib/api/api-error";
import { listReports, type Report, type ReportListItem } from "@/lib/api/reports";
import { serverNow } from "@/lib/time";

const TITLE = "Other Open Reports in This Event";
const MIN_WIDTH = "min-w-130";

const columns: Column[] = [
  { label: "Reason", width: "w-[26%]" },
  { label: "About", width: "w-[36%]" },
  { label: "Queue", width: "w-[20%]" },
  { label: "Filed", width: "w-[18%]" },
];

const about = (other: ReportListItem, report: Report) => {
  if (other.photoId && other.photoId === report.photoId) return "This photo";
  return other.targetType === "PHOTO" ? describeTarget(other).replace("Photo", "Another photo") : describeTarget(other);
};

/** The API finds reports by event, not by person, so this is where a pattern can show. */
const findOthers = async (report: Report, eventId: string) => {
  try {
    const pages = await Promise.all(
      (["PLATFORM", "ORGANIZERS"] as const).map((queue) => listReports({ queue, status: "OPEN", eventId })),
    );
    return {
      reports: pages.flatMap((page) => page.items).filter(({ id }) => id !== report.id),
      isMore: pages.some((page) => page.nextCursor),
    };
  } catch (error) {
    // The report itself is on the page and can be decided without this.
    if (error instanceof ApiError) return null;
    throw error;
  }
};

const OthersTable = async ({ report, eventId }: { report: Report; eventId: string }) => {
  const others = await findOthers(report, eventId);
  if (!others) return <Note tone="amber">They didn’t load. Reload the page to try again.</Note>;
  if (others.reports.length === 0) return <p className="text-gray-900">There are none.</p>;

  const now = serverNow();
  return (
    <>
      <Table label={TITLE} columns={columns} minWidth={MIN_WIDTH}>
        {others.reports.map((other) => (
          <TableRow key={other.id}>
            <RowHeader>
              <Link href={`/reports/${other.id}`} prefetch={false} className="font-medium hover:underline">
                {reasonLabels[other.reason]}
              </Link>
            </RowHeader>
            <Cell>
              <span className="wrap-anywhere">{about(other, report)}</span>
            </Cell>
            <Cell muted>{other.queue === "PLATFORM" ? "Platform" : "Organizers"}</Cell>
            <Cell muted>
              <TimeAgo at={other.createdAt} now={now} />
            </Cell>
          </TableRow>
        ))}
      </Table>
      {others.isMore && <p className="text-[13px] text-gray-900">There are more: see all of this event’s reports.</p>}
    </>
  );
};

export const OtherReports = ({ report, eventId }: { report: Report; eventId: string }) => (
  <Card
    title={TITLE}
    description={report.status === "OPEN" ? "Look for a pattern before you decide." : undefined}
    action={<PageLink href={`/reports?event=${eventId}`}>View Event’s Reports</PageLink>}
  >
    <Suspense
      fallback={<TableSkeleton label="Other Reports" columns={columns} minWidth={MIN_WIDTH} rows={2} rowHeight="h-5" />}
    >
      <OthersTable report={report} eventId={eventId} />
    </Suspense>
  </Card>
);
