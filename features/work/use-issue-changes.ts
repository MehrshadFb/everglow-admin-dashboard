import { useEffect, useRef, useState } from "react";
import { saveIssue } from "@/features/work/actions";
import { describeNewer, type EditableIssue, type Field, isSame } from "@/features/work/editable-issue";
import { type IssueForm, pickInput } from "@/features/work/issue-form";
import { type Refusal, UNCERTAIN } from "@/features/work/refusals";

type Change = {
  field: Field;
  value: IssueForm[Field];
  /** What it was when someone chose the new value. */
  from: IssueForm[Field];
  /** Whether it was saved. */
  done: (isSaved: boolean) => void;
};

/** What went back to how it was, and why. */
export type Refused = { fields: Field[]; refusal: Refusal };

/** Someone else can keep saving first. After this many tries it is time to say so. */
const MOST_TRIES = 3;

const withChanges = (form: IssueForm, changes: Change[]): IssueForm =>
  changes.reduce((sum, { field, value }) => ({ ...sum, [field]: value }), form);

const newerOf = (page: EditableIssue, answer: EditableIssue) => (answer.version > page.version ? answer : page);

const changedFirst = (field: Field, issue: EditableIssue): Refusal => ({
  message: `Someone else changed this first, so yours wasn’t saved. ${describeNewer(field, issue)} Change it again if you still want to.`,
  next: "reload",
  fields: [],
});

/** The refusals of the tracker are about a form. Here nobody typed anything, so some need other words. */
const pickHelp: Partial<Record<string, string>> = {
  typeId: "This type is no longer on the list, so it wasn’t saved. Reload to see what there is now.",
  areaId: "This area is no longer on the list, so it wasn’t saved. Reload to see what there is now.",
  projectId: "This project is no longer on the list, so it wasn’t saved. Reload to see what there is now.",
  assigneeId: "This person can’t be given issues any more. Reload to see who can.",
  labelIds: "One of these labels is no longer on the list, so nothing was saved. Reload to see what there is now.",
  parentKey: "That issue isn’t there any more, so nothing was saved.",
  blockedByKeys: "One of these issues isn’t there any more, or there are more than 50. Nothing was saved.",
};

const forPick = (refusal: Refusal): Refusal => {
  // A loop names two fields and has words of its own.
  const message = refusal.fields.length === 1 && pickHelp[refusal.fields[0]!];
  return message ? { ...refusal, message, next: "reload" } : refusal;
};

/**
 * Changes one value of an issue at a time, without a form. What was chosen shows at once and is sent in the order it was
 * chosen, each with the version that the one before it made. When it is refused, the old value comes back.
 *
 * When someone else saved a newer version first, the choice is sent again on top of theirs, but only while they left
 * this value alone. The tracker still checks the version each time, so nobody's change is overwritten unseen.
 */
export const useIssueChanges = (page: EditableIssue) => {
  const [answered, setAnswered] = useState(page);
  const [waiting, setWaiting] = useState<Change[]>([]);
  const [refused, setRefused] = useState<Refused[]>([]);
  const issue = newerOf(page, answered);

  // The same three for code that waited for an answer.
  const newest = useRef(page);
  const queue = useRef<Change[]>([]);
  const isSending = useRef(false);
  useEffect(() => {
    newest.current = newerOf(page, newest.current);
  }, [page]);

  const sendOne = async ({ field, value, from }: Change): Promise<Refusal | null> => {
    for (let tries = 1; ; tries++) {
      const { key, version, form } = newest.current;
      if (!isSame(form[field], from)) return changedFirst(field, newest.current);
      const input = pickInput({ ...form, [field]: value }, [field]);
      const answer = await saveIssue(key, { version, ...input }).catch(() => ({
        refusal: UNCERTAIN,
        newer: undefined,
      }));
      const latest = answer.refusal ? answer.newer : answer.saved;
      if (latest) newest.current = newerOf(newest.current, latest);
      if (!answer.refusal) return null;
      if (!latest || tries === MOST_TRIES) return forPick(answer.refusal);
    }
  };

  const sendAll = async () => {
    if (isSending.current) return;
    isSending.current = true;
    for (let next = queue.current[0]; next; next = queue.current[0]) {
      const sent = next;
      const refusal = await sendOne(sent);
      // What was chosen after it for the same value was built on it. When nobody could answer, the rest would only
      // fail one by one.
      const over = queue.current.filter(
        (change) => change === sent || (refusal && (change.field === sent.field || refusal.next === "retry")),
      );
      queue.current = queue.current.filter((change) => !over.includes(change));
      setAnswered(newest.current);
      setWaiting(queue.current);
      if (refusal) {
        const fields = [...new Set(over.map(({ field }) => field))];
        setRefused((earlier) => [...earlier, { fields, refusal }]);
      }
      over.forEach(({ done }) => done(!refusal));
    }
    isSending.current = false;
  };

  return {
    /** The newest version this page has seen. */
    issue,
    /** What to show: that version with what is on its way. */
    form: withChanges(issue.form, waiting),
    /** Resolves once it is clear whether it was saved. */
    change: <F extends Field>(field: F, value: IssueForm[F]) => {
      const from = withChanges(newest.current.form, queue.current)[field];
      if (isSame(from, value)) return Promise.resolve(true);
      return new Promise<boolean>((done) => {
        queue.current = [...queue.current, { field, value, from, done }];
        setWaiting(queue.current);
        void sendAll();
      });
    },
    /** For a change that can't even be tried, because the value is no longer the one on the page. */
    refuse: (field: Field) =>
      setRefused((earlier) => [...earlier, { fields: [field], refusal: changedFirst(field, newest.current) }]),
    /** One at a time. */
    refused: refused[0] ?? null,
    forgetRefused: () => setRefused((earlier) => earlier.slice(1)),
  };
};
