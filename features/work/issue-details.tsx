import Link from "next/link";
import { Card } from "@/components/ui/card";
import { DetailsList } from "@/components/ui/details-list";
import { Tag } from "@/components/ui/tag";
import { describeActor, issueHref, priorityLabels } from "@/features/work/describe-issue";
import { IssueKey, MemberName, PriorityIcon, StatusBadge } from "@/features/work/issue-marks";
import type { IssueDetails as Issue } from "@/features/work/issue-shape";

type IssueLinkProps = { issue: NonNullable<Issue["parent"]> };

const IssueLink = ({ issue }: IssueLinkProps) => (
  <span className="flex flex-col items-start gap-1">
    <Link href={issueHref(issue.key)} prefetch={false} className="hover:underline">
      <IssueKey>{issue.key}</IssueKey> {issue.title}
    </Link>
    <StatusBadge status={issue.status} />
  </span>
);

export const IssueDetails = ({ issue }: { issue: Issue }) => (
  <Card title="Details">
    <DetailsList
      asRows
      details={[
        { label: "Status", value: <StatusBadge status={issue.status} /> },
        {
          label: "Priority",
          value: (
            <span className="inline-flex items-center gap-2 align-bottom">
              <PriorityIcon priority={issue.priority} isNamed />
              {priorityLabels[issue.priority]}
            </span>
          ),
        },
        { label: "Assignee", value: <MemberName member={issue.assignee} /> },
        { label: "Project", value: issue.project?.name ?? "No Project" },
        { label: "Type", value: <Tag>{issue.type.name}</Tag> },
        { label: "Area", value: <Tag>{issue.area.name}</Tag> },
        ...(issue.labels.length
          ? [
              {
                label: "Labels",
                value: (
                  <span className="flex flex-wrap gap-1">
                    {issue.labels.map(({ id, name }) => (
                      <Tag key={id}>{name}</Tag>
                    ))}
                  </span>
                ),
              },
            ]
          : []),
        ...(issue.parent ? [{ label: "Part Of", value: <IssueLink issue={issue.parent} /> }] : []),
        {
          label: "Blocked By",
          value: issue.blockedBy.length ? (
            <ul className="flex flex-col gap-2.5">
              {issue.blockedBy.map((blocker) => (
                <li key={blocker.key}>
                  <IssueLink issue={blocker} />
                </li>
              ))}
            </ul>
          ) : (
            "Nothing"
          ),
        },
        {
          label: "Created By",
          value: <MemberName member={{ ...issue.createdBy, name: describeActor(issue.createdBy, issue.createdFor) }} />,
        },
      ]}
    />
  </Card>
);
