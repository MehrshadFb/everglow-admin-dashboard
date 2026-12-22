// The parser hands everything to its extensions as `this`, which an arrow function doesn't get.
/* eslint-disable no-restricted-syntax */
import "server-only";
import type { Extension as FromMarkdown } from "mdast-util-from-markdown";
import { gfmFootnoteFromMarkdown } from "mdast-util-gfm-footnote";
import { gfmStrikethroughFromMarkdown } from "mdast-util-gfm-strikethrough";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTaskListItemFromMarkdown } from "mdast-util-gfm-task-list-item";
import { blockQuote, list } from "micromark-core-commonmark";
import { gfmFootnote } from "micromark-extension-gfm-footnote";
import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";
import { gfmTable } from "micromark-extension-gfm-table";
import { gfmTaskListItem } from "micromark-extension-gfm-task-list-item";
import type {
  Code,
  Construct,
  ContainerState,
  Extension,
  State,
  TokenizeContext,
  Tokenizer,
} from "micromark-util-types";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    address: "address";
  }
}

const is = (code: Code, pattern: RegExp) => code !== null && code >= 0 && pattern.test(String.fromCharCode(code));

/** Line ends and tabs are negative numbers here. */
const isEnd = (code: Code) => code === null || code <= 32 || is(code, /[\s<`]/);

/** At the end of an address these belong to the sentence around it. */
const isTrail = (code: Code) => is(code, /[!"'),.:;?*_~]/);

/**
 * Reads a bare "https://example.com/a" as one piece, so that the underscores in "/__tests__/" stay what they are. It
 * goes over each character at most twice. The extension everyone uses for this, a part of remark-gfm, looks again from
 * every character, and one address with fifty thousand question marks kept the server busy for twenty seconds.
 */
const tokenizeAddress: Tokenizer = (effects, ok, nok) => {
  // Brackets that were opened inside the address close inside it: "(see https://example.com/a_(b))".
  let round = 0;
  let square = 0;
  const isOver = (code: Code) => isEnd(code) || (square === 0 && is(code, /\]/));
  const isLoose = (code: Code) => isTrail(code) && !(round > 0 && is(code, /\)/));

  const read =
    (word: string, next: State): State =>
    (code) => {
      if (code === null || String.fromCharCode(code).toLowerCase() !== word[0]) return nok(code);
      effects.consume(code);
      return word.length > 1 ? read(word.slice(1), next) : next;
    };

  const done: State = (code) => {
    effects.exit("address");
    return ok(code);
  };

  /** All the punctuation in a row, if the address goes on behind it. */
  const tokenizePunctuation: Tokenizer = (run, goesOn, stops) => {
    const next: State = (code) => {
      if (isOver(code)) return stops(code);
      if (!isLoose(code)) return goesOn(code);
      run.consume(code);
      return next;
    };
    return next;
  };

  const inside: State = (code) => {
    if (isOver(code)) return done(code);
    if (isLoose(code)) return effects.attempt({ tokenize: tokenizePunctuation, partial: true }, inside, done)(code);
    if (is(code, /\(/)) round++;
    if (is(code, /\)/)) round--;
    if (is(code, /\[/)) square++;
    if (is(code, /\]/)) square--;
    effects.consume(code);
    return inside;
  };

  const host: State = (code) => (is(code, /[\p{L}\p{N}[]/u) ? inside(code) : nok(code));
  const afterHttp: State = (code) => (is(code, /s/i) ? read("s://", host) : read("://", host))(code);

  return (code) => {
    effects.enter("address");
    return read("http", afterHttp)(code);
  };
};

const address = {
  name: "address",
  tokenize: tokenizeAddress,
  previous: (code: Code) => !is(code, /[\p{L}\p{N}_]/u),
};

const addresses: Extension = { text: { [72]: address, [104]: address } };

const addressesFromMarkdown: FromMarkdown = {
  enter: {
    address(token) {
      // A link can't hold another one, so in "[https://a.example](https://b.example)" it is only text.
      const isInLink = this.stack.some(({ type }) => type === "link");
      this.enter(isInLink ? { type: "text", value: "" } : { type: "link", url: "", children: [] }, token);
    },
  },
  exit: {
    address(token) {
      const value = this.sliceSerialize(token);
      const node = this.stack.at(-1);
      if (node?.type === "text") node.value = value;
      if (node?.type === "link") Object.assign(node, { url: value, children: [{ type: "text", value }] });
      this.exit(token);
    },
  },
};

/** How many lists, quotes and footnotes may be open inside each other. */
const MAX_OPEN = 20;

/** What is open in each text that is being read, and what was opened last. */
const openIn = new WeakMap<
  TokenizeContext,
  { states: Set<ContainerState>; last?: { at: number; state: ContainerState } }
>();

/**
 * Stops the parser when a text opens too many of these inside each other. On every line it goes through all that are
 * open, also on an empty one, so three thousand in each other and three thousand empty lines took it fifteen seconds.
 * There are too many ways to write a nested list to look for them in the text. Here the parser itself says what is open.
 */
const limited = (container: Construct): Construct => ({
  ...container,
  tokenize(effects, ok, nok) {
    const at = this.now().offset;
    const state = this.containerState!;
    const open = openIn.get(this) ?? { states: new Set() };
    openIn.set(this, open);
    // The parser looks whether something opens here, and then reads the same place again to open it.
    if (open.last?.at === at) open.states.delete(open.last.state);

    const opened: State = (code) => {
      open.last = { at, state };
      if (open.states.add(state).size > MAX_OPEN) throw new Error("This text is nested too deeply to read.");
      return ok(code);
    };
    return container.tokenize.call(this, effects, opened, nok);
  },
  exit(effects) {
    openIn.get(this)?.states.delete(this.containerState!);
    container.exit?.call(this, effects);
  },
});

const limitedIn = ({ document = {}, ...others }: Extension): Extension => ({
  ...others,
  document: Object.fromEntries(
    Object.entries(document).map(([code, containers]) => [code, [containers].flat().map((one) => limited(one!))]),
  ),
});

const DIGITS = Array.from({ length: 10 }, (_, digit) => 48 + digit);

/** The lists and quotes of Markdown itself. They come before the parser's own, which then find nothing more to open. */
const containers: Extension = {
  document: Object.fromEntries([...[42, 43, 45, ...DIGITS].map((code) => [code, list]), [62, blockQuote]]),
};

/** The part of a Markdown parser that a plugin can add to. */
type Parser = { data: () => object };

/**
 * What GitHub adds to Markdown: tables, struck out text, checklists, footnotes, and links from bare addresses. Not from
 * "www.example.com" or an email address.
 */
export const gitHubSyntax = function (this: Parser) {
  Object.assign(this.data(), {
    micromarkExtensions: [
      gfmTable(),
      gfmStrikethrough(),
      gfmTaskListItem(),
      ...[gfmFootnote(), containers].map(limitedIn),
      addresses,
    ],
    fromMarkdownExtensions: [
      gfmTableFromMarkdown(),
      gfmStrikethroughFromMarkdown(),
      gfmTaskListItemFromMarkdown(),
      gfmFootnoteFromMarkdown(),
      addressesFromMarkdown,
    ],
  });
};
