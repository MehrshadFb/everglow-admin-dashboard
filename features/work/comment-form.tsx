"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { MarkdownEditor } from "@/components/editor/markdown-editor";
import type { Suggestion } from "@/components/editor/suggest";
import { Button } from "@/components/ui/button";
import { Note } from "@/components/ui/note";
import { sendComment } from "@/features/work/actions";
import { useSayDone } from "@/features/work/comments-card";
import { commentsHref } from "@/features/work/describe-issue";
import { helpFor } from "@/features/work/refusals";
import { useAnswer, useFocusOnRefusal } from "@/features/work/use-answer";
import { useDraft, useIsReady } from "@/lib/use-draft";

export const MAX_COMMENT = 20_000;

/** Where a new comment is kept until it is sent. */
export const newCommentDraft = (memberId: string, issueKey: string) => `${memberId}:comment:${issueKey}`;

type CommentFormProps = {
  issueKey: string;
  people: Suggestion[];
  /** Whose draft it is. */
  memberId: string;
  /** A new comment shows on the first page only. */
  isFirstPage: boolean;
};

export const CommentForm = ({ issueKey, people, memberId, isFirstPage }: CommentFormProps) => {
  const router = useRouter();
  const isReady = useIsReady();
  const [draft, setDraft, readDraft] = useDraft(newCommentDraft(memberId, issueKey), "");
  const { isBusy, refusal, send } = useAnswer();
  const form = useFocusOnRefusal(refusal);
  const sayDone = useSayDone();
  const body = draft ?? "";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!body.trim()) return form.current?.querySelector("textarea")?.focus();
    const answer = await send(() => sendComment(issueKey, body));
    if (!answer || answer.refusal) return;
    if ((readDraft() ?? "") !== body) return sayDone("Comment added, without what you typed since", { isTyping: true });
    setDraft(null);
    sayDone("Comment added");
    if (!isFirstPage) router.push(commentsHref(issueKey));
  };

  return (
    <form ref={form} inert={!isReady} onSubmit={submit} className="flex flex-col gap-3 border-t border-gray-400 pt-5">
      <MarkdownEditor
        label="New Comment"
        isLabelHidden
        placeholder="Write a comment. Type @ to mention someone, or EV- and a number to link an issue."
        rows={2}
        maxLength={MAX_COMMENT}
        value={body}
        onChange={(value) => setDraft(value || null)}
        people={people}
        error={helpFor(refusal, "body")}
        actions={
          <Button type="submit" variant="primary" isBusy={isBusy}>
            {isBusy ? "Sending…" : "Add Comment"}
          </Button>
        }
      />
      {refusal && (
        <Note tone="red" role="alert" title="Not Added">
          {refusal.message}
        </Note>
      )}
    </form>
  );
};
