"use client";

import { type DragEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { PageLink } from "@/components/ui/button";
import { DoneStatus } from "@/components/ui/done-status";
import { moveIssue } from "@/features/work/actions";
import { BoardCard, type BoardIssue } from "@/features/work/board-card";
import { BoardColumn, BoardColumns } from "@/features/work/board-columns";
import { nameIssue, statusLabels } from "@/features/work/describe-issue";
import type { IssueStatus } from "@/features/work/generated/enums";
import { RefusalDialog } from "@/features/work/refusal-dialog";
import { useAnswer } from "@/features/work/use-answer";

type Column = {
  status: IssueStatus;
  /** How many there are, also those that aren't shown. */
  count: number;
  issues: BoardIssue[];
  /** The list with all of them. */
  href: string;
};

export const Board = ({ columns, loadedAt }: { columns: Column[]; loadedAt: ReactNode }) => {
  const { refusal, send, forget } = useAnswer();
  const [dragged, setDragged] = useState<BoardIssue | null>(null);
  const [over, setOver] = useState<IssueStatus | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  /** The last one that was asked to move, for the dialog that says why it didn't. */
  const [asked, setAsked] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const moved = useRef<string | null>(null);

  // A moved card is drawn anew in its other column, and the focus that was on its menu would be lost.
  useEffect(() => {
    if (!moved.current || document.activeElement !== document.body) return;
    board.current?.querySelector<HTMLElement>(`[data-key="${moved.current}"] button`)?.focus();
    moved.current = null;
  }, [columns]);

  const move = async ({ key, title, status: from }: BoardIssue, to: IssueStatus) => {
    // One at a time. The card on its way says that it is moving.
    if (moving || from === to) return;
    setMoving(key);
    setAsked(nameIssue({ key, title }));
    setDone(null);
    moved.current = key;
    const answer = await send(() => moveIssue(key, { from, to }));
    setMoving(null);
    if (answer?.refusal) moved.current = null;
    else if (answer) setDone(`${key} moved to ${statusLabels[to]}`);
  };

  const stopDragging = () => {
    setDragged(null);
    setOver(null);
  };

  /** Only a card of this board can be dropped, and only on another column. */
  const dropTarget = (status: IssueStatus) => {
    if (!dragged || dragged.status === status) return {};
    return {
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(status);
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        stopDragging();
        void move(dragged, status);
      },
    };
  };

  return (
    <div ref={board} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-x-3">
        <DoneStatus>{done}</DoneStatus>
        {loadedAt}
      </div>
      <BoardColumns>
        {columns.map(({ status, count, issues, href }) => (
          <BoardColumn key={status} status={status} count={count} data-over={over === status} {...dropTarget(status)}>
            {issues.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {issues.map((issue) => (
                  <BoardCard
                    key={issue.key}
                    issue={issue}
                    isMoving={moving === issue.key}
                    onMove={(to) => void move(issue, to)}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", issue.key);
                      setDragged(issue);
                    }}
                    onDragEnd={stopDragging}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-1 pb-1 text-gray-900">No issues</p>
            )}
            {count > issues.length && (
              <PageLink variant="tertiary" href={href}>
                Show {count - issues.length} More <span className="sr-only">in {statusLabels[status]}</span>
              </PageLink>
            )}
          </BoardColumn>
        ))}
      </BoardColumns>
      {refusal && <RefusalDialog title="Issue Not Moved" about={asked} refusal={refusal} onClose={forget} />}
    </div>
  );
};
