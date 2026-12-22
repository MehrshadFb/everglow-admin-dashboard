import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { LoadBoundary } from "@/components/ui/load-boundary";
import { PageHeader } from "@/components/ui/page-header";
import { PageStatus } from "@/components/ui/pagination";
import { TimeAgo } from "@/components/ui/time";
import { BranchCard } from "@/features/work/branch-card";
import { commentsHref, issueHref } from "@/features/work/describe-issue";
import { findIssue } from "@/features/work/find-issue";
import { LatestActivity } from "@/features/work/issue-activity";
import { ActivitySkeleton, CommentsSkeleton } from "@/features/work/issue-skeletons";
import { IssueColumns } from "@/features/work/issue-columns";
import { IssueComments } from "@/features/work/issue-comments";
import { IssueDetails } from "@/features/work/issue-details";
import { formatIssueKey, readIssueKey } from "@/features/work/issue-key";
import { Markdown } from "@/features/work/markdown";
import { readTrackerPage } from "@/features/work/page";
import { SubIssues } from "@/features/work/sub-issues";
import { TrackerDown } from "@/features/work/tracker-down";
import { requireWork } from "@/features/work/work-access";
import { serverNow } from "@/lib/time";

/** Only the key: what the issue says is for people who may open it. */
export const generateMetadata = async ({ params }: PageProps<"/issues/[key]">): Promise<Metadata> => {
  const number = readIssueKey((await params).key);
  return { title: number === null ? "Issue" : formatIssueKey(number) };
};

const IssuePage = async ({ params, searchParams }: PageProps<"/issues/[key]">) => {
  const work = await requireWork();
  const { key } = await params;
  if (work.status === "down") return <TrackerDown reason={work.reason} path={issueHref(key)} />;

  const issue = await findIssue(work.actor, key);
  if (!issue) notFound();
  const page = readTrackerPage(await searchParams);

  return (
    <>
      <PageHeader
        back={{ href: "/issues", label: "Issues" }}
        title={issue.title}
        description={
          <>
            {issue.key} · Updated{" "}
            <span className="lowercase">
              <TimeAgo at={issue.updatedAt.toISOString()} now={serverNow()} />
            </span>
          </>
        }
        actions={<CopyButton label="Copy Link" path={issueHref(issue.key)} />}
      />
      <IssueColumns
        main={
          <>
            <Card title="Description">
              {issue.description.trim() ? (
                <Markdown text={issue.description} mentions={issue.mentions} />
              ) : (
                <p className="text-gray-900">No description yet.</p>
              )}
            </Card>
            {issue.subIssues.length > 0 && <SubIssues issue={issue} />}
            <PageStatus page={page} />
            <div id="comments" className="scroll-mt-6">
              <Card title="Comments">
                <LoadBoundary key={commentsHref(issue.key, page)} what="The comments">
                  <Suspense fallback={<CommentsSkeleton />}>
                    <IssueComments actor={work.actor} issueKey={issue.key} page={page} />
                  </Suspense>
                </LoadBoundary>
              </Card>
            </div>
          </>
        }
        side={
          <>
            <IssueDetails issue={issue} />
            <BranchCard issue={issue} />
            <Card title="Activity">
              <LoadBoundary what="The activity">
                <Suspense fallback={<ActivitySkeleton />}>
                  <LatestActivity actor={work.actor} issueKey={issue.key} />
                </Suspense>
              </LoadBoundary>
            </Card>
          </>
        }
      />
    </>
  );
};

export default IssuePage;
