import "server-only";
import { issueHref, statusLabels } from "@/features/work/describe-issue";
import { formatIssueKey, KEY_IN_TEXT, readIssueKey } from "@/features/work/issue-key";
import type { toComment } from "@/features/work/issue-shape";
import { issuesHref } from "@/features/work/issue-view";
import { HANDLE_IN_TEXT } from "@/features/work/mentions";
import { findBox, isTicked } from "@/features/work/tick";

/** Who and what a text names, as the tracker sends them with it. */
export type Mentions = ReturnType<typeof toComment>["mentions"];

/** The little these plugins need to know about a parsed text. */
export type MarkdownNode = {
  type: string;
  value?: string;
  children?: MarkdownNode[];
  data?: { hName?: string; hProperties: Record<string, string> };
  /** Only of a list item with a box. */
  checked?: boolean | null;
  position?: { start: { offset?: number } };
};

/** Far more than anyone writes, and far less than would exhaust the server while it is drawn. */
const MAX_DEPTH = 40;

/** Fifty thousand ">" are a valid text, nested fifty thousand deep. Refused here, before anything goes through it. */
export const limitDepth = () => (tree: MarkdownNode) => {
  let level = [tree];
  for (let depth = 0; level.length; depth++) {
    if (depth > MAX_DEPTH) throw new Error("This text is nested too deeply to draw.");
    level = level.flatMap(({ children = [] }) => children);
  }
};

/** A link of ours. The mark tells it from a link someone wrote, which may not lead to a page of the dashboard. */
const mention = (text: string, href: string, title: string): MarkdownNode => ({
  type: "mention",
  data: { hName: "a", hProperties: { href, title, dataMention: "" } },
  children: [{ type: "text", value: text }],
});

const findLinks = ({ members, issues }: Mentions) => {
  const handles = new Map(members.map((member) => [member.handle, member]));
  const keys = new Map(issues.map((issue) => [issue.key, issue]));

  return (text: string) => {
    const found = [
      ...[...text.matchAll(HANDLE_IN_TEXT)].map((match) => {
        const member = handles.get(match[1]!.toLowerCase());
        return member && { match, href: issuesHref({ assignee: member.id }), title: `Issues of ${member.name}` };
      }),
      ...[...text.matchAll(KEY_IN_TEXT)].map((match) => {
        const number = readIssueKey(match[0]);
        const issue = number === null ? undefined : keys.get(formatIssueKey(number));
        return issue && { match, href: issueHref(issue.key), title: `${issue.title} (${statusLabels[issue.status]})` };
      }),
    ];
    return found.filter((link) => link !== undefined).toSorted((a, b) => a.match.index - b.match.index);
  };
};

/** Turns "@sam.r" and "EV-412" into links, only where the tracker says who or what they are. Code and links stay. */
export const linkMentions = (mentions: Mentions) => {
  const linksIn = findLinks(mentions);

  const split = (text: string): MarkdownNode[] => {
    const nodes: MarkdownNode[] = [];
    let end = 0;
    for (const { match, href, title } of linksIn(text)) {
      if (match.index > end) nodes.push({ type: "text", value: text.slice(end, match.index) });
      nodes.push(mention(match[0], href, title));
      end = match.index + match[0].length;
    }
    if (end < text.length) nodes.push({ type: "text", value: text.slice(end) });
    return nodes;
  };

  const visit = (node: MarkdownNode) => {
    if (node.type === "link" || node.type === "linkReference") return;
    node.children = node.children?.flatMap((child) => {
      if (child.type === "text") return split(child.value ?? "");
      visit(child);
      return [child];
    });
  };
  return () => visit;
};

const wordsIn = ({ value = "", children = [] }: MarkdownNode): string => value + children.map(wordsIn).join("");

/**
 * Gives each item of a checklist its box, and says where that stands in the text, so that it can be ticked there. One
 * that isn't found, or that says something else there, has no place and stays a picture.
 */
export const markBoxes = (text: string) => () => {
  const visit = (node: MarkdownNode) => {
    node.children?.forEach(visit);
    const { checked, position, children: [first] = [] } = node;
    if (typeof checked !== "boolean") return;
    const [from, to] = [position?.start.offset, first?.position?.start.offset];
    const at = from === undefined || to === undefined ? null : findBox(text, from, to);
    const isFound = at !== null && isTicked(text, at) === checked;
    node.data = {
      hProperties: {
        dataBox: checked ? "x" : "",
        dataBoxAt: isFound ? String(at) : "",
        dataBoxLabel: (first ? wordsIn(first).trim().slice(0, 200) : "") || "Box",
      },
    };
  };
  return visit;
};

/** A new line in a comment is meant as one. Markdown by itself would join the two lines. */
export const keepLineBreaks = () => {
  const visit = (node: MarkdownNode) => {
    node.children = node.children?.flatMap((child) => {
      visit(child);
      if (child.type !== "text") return [child];
      return (child.value ?? "")
        .split("\n")
        .flatMap((value, line) => [...(line ? [{ type: "break" }] : []), { type: "text", value }]);
    });
  };
  return visit;
};
