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

export const isTooMuchToParse = (text: string) => {
  const lines = text.split(/\r\n?|\n/);
  // A short row of a table is filled up to the width of the first one, so a few characters can ask for many cells.
  const widest = lines.reduce((most, line) => Math.max(most, countOf(line, /\|/g)), 0);
  return (
    lines.length > MAX_LINES ||
    widest * lines.length > MAX_CELLS ||
    countOf(text, MARK) > MAX_MARKS ||
    NESTED.test(text)
  );
};
