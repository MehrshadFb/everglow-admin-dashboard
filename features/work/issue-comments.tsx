import { Pagination } from "@/components/ui/pagination";
import { DateTime } from "@/components/ui/time";
import type { Actor } from "@/features/work/access";
import { listComments } from "@/features/work/comments";
import { commentsHref } from "@/features/work/describe-issue";
import { MemberName } from "@/features/work/issue-marks";
import { Markdown } from "@/features/work/markdown";
import { chooseDrawn } from "@/features/work/markdown-limits";
import { cursorOf, type ListPage } from "@/lib/list-page";

const PER_PAGE = 20;

type Comment = Awaited<ReturnType<typeof listComments>>["comments"][number];

const CommentItem = ({ comment, isDrawn }: { comment: Comment; isDrawn: boolean }) => (
  <li className="flex flex-col gap-2 border-b border-gray-400 pb-5 last:border-b-0 last:pb-0">
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <strong className="font-medium">
        <MemberName member={comment.author} />
      </strong>
      <span className="text-[13px] text-gray-900">
        {comment.actingFor && `Agent for ${comment.actingFor.name} · `}
        <DateTime at={comment.createdAt.toISOString()} />
        {comment.editedAt && " · Edited"}
      </span>
    </p>
    <div className="sm:pl-8">
      <Markdown text={comment.body} mentions={comment.mentions} isDrawn={isDrawn} />
    </div>
  </li>
);

type IssueCommentsProps = { actor: Actor; issueKey: string; page: ListPage };

/** The newest page first, and each page reads downwards, so the latest comment stands last. */
export const IssueComments = async ({ actor, issueKey, page }: IssueCommentsProps) => {
  const { comments, nextCursor } = await listComments(actor, issueKey, { limit: PER_PAGE, cursor: cursorOf(page) });
  // The latest come first here, so they are the ones drawn when there is too much.
  const drawn = chooseDrawn(comments.map(({ body }) => body));
  const items = comments.map((comment, at) => ({ comment, isDrawn: drawn[at]! })).toReversed();

  return (
    <>
      {(page.number > 1 || nextCursor) && (
        <Pagination
          label="Comment Pages"
          page={page}
          nextCursor={nextCursor}
          count={comments.length}
          nouns={["comment", "comments"]}
          steps={["Newer", "Older"]}
          hrefOf={(to) => commentsHref(issueKey, to)}
        />
      )}
      {comments.length ? (
        <ul className="flex flex-col gap-5">
          {items.map(({ comment, isDrawn }) => (
            <CommentItem key={comment.id} comment={comment} isDrawn={isDrawn} />
          ))}
        </ul>
      ) : (
        <p className="text-gray-900">{page.number > 1 ? "Nothing left on this page." : "No comments yet."}</p>
      )}
    </>
  );
};
