import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLink } from "@/components/ui/button";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { PageHeader } from "@/components/ui/page-header";
import { PageStatus } from "@/components/ui/pagination";
import { newIssueHref } from "@/features/work/describe-issue";
import { IssueFilters } from "@/features/work/issue-filters";
import { IssueList, IssueListSkeleton } from "@/features/work/issue-list";
import { issuesHref, readIssueView } from "@/features/work/issue-view";
import { TrackerDown } from "@/features/work/tracker-down";
import { requireWork } from "@/features/work/work-access";

export const metadata: Metadata = { title: "Issues" };

const IssuesPage = async ({ searchParams }: PageProps<"/issues">) => {
  const work = await requireWork();
  if (work.status === "down") return <TrackerDown reason={work.reason} path="/issues" />;

  const view = readIssueView(await searchParams);

  return (
    <>
      <PageHeader
        title="Issues"
        description="Everything the team is working on."
        actions={
          <PageLink variant="primary" href={newIssueHref()}>
            New Issue
          </PageLink>
        }
      />
      <PageStatus page={view.page} />
      <IssueFilters view={view} actor={work.actor} />
      {/* A new key for each view, so the old issues never stand under the new filters while it loads. */}
      <LoadBoundary key={issuesHref(view)} what="The issues">
        <Suspense fallback={<IssueListSkeleton />}>
          <IssueList actor={work.actor} view={view} />
        </Suspense>
      </LoadBoundary>
    </>
  );
};

export default IssuesPage;
