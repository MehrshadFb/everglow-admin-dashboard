import { PageHeader } from "@/components/ui/page-header";
import { ReportTableSkeleton } from "@/features/reports/report-table";

const ReportsLoading = () => (
  <>
    <PageHeader title="Reports" description="Photos, members and events that people on Everglow have reported." />
    <ReportTableSkeleton tab="platform" />
  </>
);

export default ReportsLoading;
