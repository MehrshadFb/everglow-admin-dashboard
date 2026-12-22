/**
 * The time a Markdown parser needs can grow with the square of what it is given, and while it runs the server answers
 * nobody. Fifty thousand characters written to hurt took it down for good. These limits are far above anything a
 * person writes and keep the worst text there is well under a second. Past them it is shown as it was typed.
 */
const MAX_MARKS = 3_000;
const MAX_LINES = 3_000;
const MAX_CELLS = 20_000;

/** Each of these may open something that the parser then looks for the end of, or a list or a quote. */
const MARK = /[*_~[\]!<>`&@\\]|[-+](?=[ \t])|\d[.)](?=[ \t])/g;

/** Eleven lists or quotes inside each other, opened on one line. */
const NESTED = /^(?:[ \t]*(?:>|(?:[-+*]|\d{1,9}[.)])(?=[ \t]))){11}/m;

const countOf = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

/** How much work it is to draw a text, where 1 is the most that is done for one. */
const effortOf = (text: string) => {
  if (NESTED.test(text)) return Infinity;
  const lines = text.split(/\r\n?|\n/);
  // A short row of a table is filled up to the width of the first one, so a few characters can ask for many cells.
  const widest = lines.reduce((most, line) => Math.max(most, countOf(line, /\|/g)), 0);
  return Math.max(lines.length / MAX_LINES, (widest * lines.length) / MAX_CELLS, countOf(text, MARK) / MAX_MARKS);
};

export const isTooMuchToParse = (text: string) => effortOf(text) > 1;

/**
 * Twenty comments that each stay within the limits are still twenty times the work, and a page of many megabytes. All
 * the comments of a page together get as much as two such texts, which is far more than a page of real ones needs.
 */
const MAX_PAGE_EFFORT = 2;

/** Which of the texts on a page to draw, the first ones first. The others are shown as they were typed. */
export const chooseDrawn = (texts: string[]): boolean[] => {
  let left = MAX_PAGE_EFFORT;
  return texts.map((text) => {
    const effort = effortOf(text);
    if (effort > 1 || effort > left) return false;
    left -= effort;
    return true;
  });
};
