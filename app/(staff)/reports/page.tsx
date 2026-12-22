import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { LoadedAt, LoadedAtSkeleton } from "@/components/ui/loaded-at";
import { ReportTable } from "@/features/reports/report-table";
import { ReportTableSkeleton } from "@/features/reports/report-table-skeleton";
import { readReportId, readView, viewFilters, viewHref } from "@/features/reports/report-view";
import { ReportsFrame } from "@/features/reports/reports-frame";
import { listReports, type ReportPage } from "@/lib/api/reports";
import { requireStaff } from "@/lib/auth/staff";
import { serverNow } from "@/lib/time";

export const metadata: Metadata = { title: "Reports" };

/** Nothing when the reports didn't load: the table says that. */
const ReportsLoadedAt = async ({ reports }: { reports: Promise<ReportPage> }) => {
  const isLoaded = await reports.then(
    () => true,
    () => false,
  );
  return isLoaded && <LoadedAt now={serverNow()} />;
};

const ReportsPage = async ({ searchParams }: PageProps<"/reports">) => {
  const { id: staffId } = await requireStaff();
  const params = await searchParams;

  const search = typeof params.id === "string" ? params.id : undefined;
  const reportId = search && readReportId(search);
  if (reportId) redirect(`/reports/${reportId}`);

  const view = readView(params);
  // A new key for each view, so the old rows never stand under the new tab while it loads.
  const key = viewHref(view);
  const reports = listReports(viewFilters(view));

  return (
    <ReportsFrame
      view={view}
      search={search}
      loadedAt={
        <Suspense key={key} fallback={<LoadedAtSkeleton />}>
          <ReportsLoadedAt reports={reports} />
        </Suspense>
      }
    >
      <LoadBoundary key={key} what="The reports">
        <Suspense fallback={<ReportTableSkeleton tab={view.tab} />}>
          <ReportTable reports={reports} view={view} staffId={staffId} />
        </Suspense>
      </LoadBoundary>
    </ReportsFrame>
  );
};

export default ReportsPage;
