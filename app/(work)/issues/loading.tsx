import { PageHeader } from "@/components/ui/page-header";
import { IssueFiltersSkeleton } from "@/features/work/issue-filters";
import { IssueListSkeleton } from "@/features/work/issue-list";

const IssuesLoading = () => (
  <>
    <PageHeader title="Issues" description="Everything the team is working on." />
    <IssueFiltersSkeleton />
    <IssueListSkeleton />
  </>
);

export default IssuesLoading;
