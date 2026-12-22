import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { LoadedAtWhenReady } from "@/components/ui/loaded-at-when-ready";
import { ReportTable } from "@/features/reports/report-table";
import { ReportTableSkeleton } from "@/features/reports/report-table-skeleton";
import { readView, viewFilters, viewHref } from "@/features/reports/report-view";
import { ReportsFrame } from "@/features/reports/reports-frame";
import { listReports } from "@/lib/api/reports";
import { requireStaff } from "@/lib/auth/staff";
import { readId } from "@/lib/read-id";

export const metadata: Metadata = { title: "Reports" };

const ReportsPage = async ({ searchParams }: PageProps<"/reports">) => {
  const { id: staffId } = await requireStaff();
  const params = await searchParams;

  const search = typeof params.id === "string" ? params.id : undefined;
  const reportId = search && readId(search);
  if (reportId) redirect(`/reports/${reportId}`);

  const view = readView(params);
  // A new key for each view, so the old rows never stand under the new tab while it loads.
  const key = viewHref(view);
  const reports = listReports(viewFilters(view));

  return (
    <ReportsFrame view={view} search={search} loadedAt={<LoadedAtWhenReady key={key} data={reports} />}>
      <LoadBoundary key={key} what="The reports">
        <Suspense fallback={<ReportTableSkeleton tab={view.tab} />}>
          <ReportTable reports={reports} view={view} staffId={staffId} />
        </Suspense>
      </LoadBoundary>
    </ReportsFrame>
  );
};

export default ReportsPage;
