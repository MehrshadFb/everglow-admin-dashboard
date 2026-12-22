import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { changeComment, removeComment, sendComment } from "@/features/work/actions";
import { CommentForm } from "@/features/work/comment-form";
import { CommentsCard } from "@/features/work/comments-card";
import { OwnComment } from "@/features/work/own-comment";
import { describeRefusal } from "@/features/work/refusals";
import { stubDialog } from "@/testing/stub-dialog";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push }) }));
vi.mock("@/features/work/actions", () => ({ sendComment: vi.fn(), changeComment: vi.fn(), removeComment: vi.fn() }));

let person = 0;
const show = ({ isFirstPage = true, memberId = `person-${++person}` } = {}) => {
  const card = (comment: { version: number; body: string } | null) => (
    <CommentsCard>
      {comment && (
        <OwnComment
          comment={{ id: "c1", ...comment }}
          issueKey="EV-9"
          people={[]}
          memberId={memberId}
          header={<p>Dana</p>}
        >
          {comment.body}
        </OwnComment>
      )}
      <CommentForm issueKey="EV-9" people={[]} memberId={memberId} isFirstPage={isFirstPage} />
    </CommentsCard>
  );
  const { rerender } = render(card({ version: 1, body: "Old words" }));
  return { memberId, update: (next: Parameters<typeof card>[0]) => rerender(card(next)) };
};

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const field = (name: string) => screen.getByLabelText<HTMLTextAreaElement>(name);
const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });

beforeAll(stubDialog);
beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  for (const action of [sendComment, changeComment, removeComment]) {
    vi.mocked(action).mockResolvedValue({ saved: null });
  }
});
afterEach(cleanup);

describe("CommentForm", () => {
  it("sends a comment, says so and empties itself", async () => {
    show();
    fill("New Comment", "Hello @lena");
    await press("Add Comment");
    expect(sendComment).toHaveBeenCalledExactlyOnceWith("EV-9", "Hello @lena");
    expect(screen.getByText("Comment added")).toBeDefined();
    expect(field("New Comment").value).toBe("");
    expect(push).not.toHaveBeenCalled();
  });

  it("goes to the first page, where the new comment is", async () => {
    show({ isFirstPage: false });
    fill("New Comment", "Hello");
    await press("Add Comment");
    expect(push).toHaveBeenCalledExactlyOnceWith("/issues/EV-9#comments");
  });

  it("sends nothing when there is nothing to send", async () => {
    show();
    fill("New Comment", "  \n ");
    await press("Add Comment");
    expect(sendComment).not.toHaveBeenCalled();
  });

  it("keeps the text when no answer came, and says to check first", async () => {
    vi.mocked(sendComment).mockRejectedValue(new Error("Failed to fetch"));
    show();
    fill("New Comment", "Hello");
    await press("Add Comment");
    expect(field("New Comment").value).toBe("Hello");
    expect(screen.getByRole("alert").textContent).toContain("may or may not have happened");
  });
});

describe("OwnComment", () => {
  it("saves a change of the version that was read", async () => {
    show();
    await press("Edit Comment");
    fill("Your Comment", "New words");
    await press("Save Changes");
    expect(changeComment).toHaveBeenCalledExactlyOnceWith({ id: "c1", version: 1 }, "New words");
    expect(screen.getByText("Comment changed")).toBeDefined();
  });

  it("shows a newer comment before it can be replaced", async () => {
    vi.mocked(changeComment).mockResolvedValueOnce({ refusal: describeRefusal({ code: "CHANGED_SINCE", fields: [] }) });
    const { update } = show();
    await press("Edit Comment");
    fill("Your Comment", "My words");
    await press("Save Changes");
    update({ version: 2, body: "Newer words" });
    expect(field("Your Comment").value).toBe("My words");
    expect(field("Newer Comment").value).toBe("Newer words");
    await press("Save Changes");
    expect(changeComment).toHaveBeenLastCalledWith({ id: "c1", version: 2 }, "My words");
  });

  it("moves the text to the new comment when this one was deleted meanwhile", async () => {
    vi.mocked(changeComment).mockResolvedValue({ refusal: describeRefusal({ code: "NOT_FOUND", fields: [] }) });
    const { update } = show();
    fill("New Comment", "Already here");
    await press("Edit Comment");
    fill("Your Comment", "My words");
    await press("Save Changes");
    update(null);
    expect(field("New Comment").value).toBe("Already here\n\nMy words");
    expect(screen.getByText(/was deleted meanwhile/)).toBeDefined();
  });

  it("deletes only after it asked, and only the version that was read", async () => {
    show();
    await press("Delete Comment");
    expect(removeComment).not.toHaveBeenCalled();
    const buttons = screen.getAllByRole("button", { name: "Delete Comment" });
    await act(async () => fireEvent.click(buttons.at(-1)!));
    expect(removeComment).toHaveBeenCalledExactlyOnceWith({ id: "c1", version: 1 });
    expect(screen.getByText("Comment deleted")).toBeDefined();
  });

  it("says in the dialog why a comment was not deleted", async () => {
    vi.mocked(removeComment).mockResolvedValue({ refusal: describeRefusal({ code: "CHANGED_SINCE", fields: [] }) });
    show();
    await press("Delete Comment");
    await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Delete Comment" }).at(-1)!));
    expect(screen.getByRole("dialog").textContent).toContain("Someone changed this");
  });
});
