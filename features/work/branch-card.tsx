import { Card } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { branchNameOf } from "@/features/work/branch-name";
import type { IssueDetails } from "@/features/work/issue-shape";

export const BranchCard = ({ issue }: { issue: IssueDetails }) => {
  const name = branchNameOf(issue);
  if (!name) return null;
  return (
    <Card title="Branch" description="Named the way the team names branches.">
      <p className="rounded-control bg-background-subtle px-3 py-2.5 font-mono text-[13px] wrap-anywhere">{name}</p>
      <div>
        <CopyButton label="Copy Branch Name" text={name} />
      </div>
    </Card>
  );
};
