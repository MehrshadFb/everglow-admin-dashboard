import Link from "next/link";
import { Cell, type Column, RowHeader, Table, TableRow, TableSkeleton } from "@/components/ui/table";
import { Tag } from "@/components/ui/tag";
import { TimeAgo } from "@/components/ui/time";
import { issueHref } from "@/features/work/describe-issue";
import { IssueKey, MemberName, PriorityIcon } from "@/features/work/issue-marks";
import type { IssueSummary } from "@/features/work/list-issues";

const MIN_WIDTH = "min-w-200";

const columns: Column[] = [
  { label: "Issue", width: "w-[50%]" },
  { label: "Labels", width: "w-[21%]" },
  { label: "Assignee", width: "w-[17%]" },
  { label: "Updated", width: "w-[12%]" },
];

export const IssueTags = ({ issue }: { issue: Pick<IssueSummary, "type" | "area" | "labels"> }) => (
  <span className="flex flex-wrap gap-1">
    {[issue.type, issue.area, ...issue.labels].map(({ id, name }) => (
      <Tag key={id}>{name}</Tag>
    ))}
  </span>
);

const IssueRow = ({ issue, now }: { issue: IssueSummary; now: number }) => (
  <TableRow>
    <RowHeader>
      <span className="flex items-start gap-3">
        <span className="flex pt-0.5">
          <PriorityIcon priority={issue.priority} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span>
            <IssueKey>{issue.key}</IssueKey>{" "}
            <Link
              href={issueHref(issue.key)}
              prefetch={false}
              className="ml-1 font-medium wrap-anywhere hover:underline"
            >
              {issue.title}
            </Link>
          </span>
          {issue.subIssueProgress.total > 0 && (
            <span className="text-[13px] leading-4.5 text-gray-900">
              {issue.subIssueProgress.done} of {issue.subIssueProgress.total} sub-issues done
            </span>
          )}
        </span>
      </span>
    </RowHeader>
    <Cell>
      <IssueTags issue={issue} />
    </Cell>
    <Cell>
      <MemberName member={issue.assignee} />
    </Cell>
    <Cell>
      <TimeAgo at={issue.updatedAt.toISOString()} now={now} />
    </Cell>
  </TableRow>
);

type IssueTableProps = {
  /** Names the table for a screen reader. */ label: string;
  issues: IssueSummary[];
  now: number;
};

export const IssueTable = ({ label, issues, now }: IssueTableProps) => (
  <Table label={label} columns={columns} minWidth={MIN_WIDTH}>
    {issues.map((issue) => (
      <IssueRow key={issue.key} issue={issue} now={now} />
    ))}
  </Table>
);

export const IssueTableSkeleton = () => (
  <TableSkeleton label="Issues" columns={columns} minWidth={MIN_WIDTH} rowHeight="h-6" />
);
