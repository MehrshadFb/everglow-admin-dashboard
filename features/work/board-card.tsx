import Link from "next/link";
import type { DragEventHandler } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Popover } from "@/components/ui/popover";
import { BOARD_STATUSES } from "@/features/work/board-columns";
import { issueHref, statusLabels } from "@/features/work/describe-issue";
import type { IssueStatus } from "@/features/work/generated/enums";
import { IssueKey, PriorityIcon } from "@/features/work/issue-marks";
import { IssueTags } from "@/features/work/issue-table";
import type { IssueSummary } from "@/features/work/list-issues";

export type BoardIssue = Pick<
  IssueSummary,
  "key" | "title" | "status" | "priority" | "type" | "area" | "labels" | "assignee" | "subIssueProgress"
>;

type BoardCardProps = {
  issue: BoardIssue;
  isMoving: boolean;
  onMove: (to: IssueStatus) => void;
  onDragStart: DragEventHandler;
  onDragEnd: DragEventHandler;
};

export const BoardCard = ({ issue, isMoving, onMove, onDragStart, onDragEnd }: BoardCardProps) => {
  const { key, title, status, priority, assignee, subIssueProgress } = issue;

  return (
    <li
      data-key={key}
      aria-busy={isMoving || undefined}
      draggable={!isMoving}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="flex cursor-grab flex-col gap-2.5 rounded-table bg-background p-3 shadow-card aria-busy:cursor-progress aria-busy:opacity-60"
    >
      <div className="flex min-h-6 items-center gap-2">
        <PriorityIcon priority={priority} />
        <span className="flex-1">
          <IssueKey>{key}</IssueKey>
        </span>
        {assignee && (
          <span title={assignee.name}>
            <Avatar name={assignee.name} isAgent={assignee.kind === "AGENT"} />
            <span className="sr-only">Assigned to {assignee.name}</span>
          </span>
        )}
        <Popover
          accessibleName={`Move ${key}`}
          buttonClassName="-mr-1 flex size-6 cursor-pointer items-center justify-center rounded-control text-gray-900 hover:bg-gray-100 hover:text-gray-1000"
          label={<Icon name="more" />}
        >
          <ul aria-label={`Move ${key} to another status`} className="flex flex-col">
            {BOARD_STATUSES.filter((to) => to !== status).map((to) => (
              <li key={to}>
                <button
                  type="button"
                  onClick={() => onMove(to)}
                  className="flex min-h-9 w-full cursor-pointer items-center rounded-control px-2.5 py-1.5 text-left -outline-offset-2 hover:bg-gray-100"
                >
                  Move to {statusLabels[to]}
                </button>
              </li>
            ))}
          </ul>
        </Popover>
      </div>
      <h3 className="font-medium text-pretty wrap-anywhere">
        {/* Not dragged by itself, or the browser would take its address along and leave the card behind. */}
        <Link href={issueHref(key)} prefetch={false} draggable={false} className="hover:underline">
          {title}
        </Link>
      </h3>
      <IssueTags issue={issue} />
      {(isMoving || subIssueProgress.total > 0) && (
        <p className="text-[13px] leading-4.5 text-gray-900">
          {isMoving ? "Moving…" : `${subIssueProgress.done} of ${subIssueProgress.total} sub-issues done`}
        </p>
      )}
    </li>
  );
};
