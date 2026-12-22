import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Markdown } from "@/features/work/markdown";
import { chooseDrawn } from "@/features/work/markdown-limits";
import type { Mentions } from "@/features/work/markdown-plugins";

const SAM = "00000000-0000-4000-8000-000000000002";
const mentions: Mentions = {
  members: [{ id: SAM, kind: "PERSON", name: "Sam Reyes", handle: "sam.r" }],
  issues: [{ key: "EV-412", title: "Save several photos", status: "IN_REVIEW" }],
};

const show = (text: string, named: Partial<Mentions> = {}) =>
  render(<Markdown text={text} mentions={{ members: [], issues: [], ...named }} />).container;

const linksOf = (container: HTMLElement) =>
  [...container.querySelectorAll("a")].map((link) => [link.textContent, link.getAttribute("href")]);

/** Everything in a page that can load something, run something or lead somewhere by itself. */
const DANGEROUS =
  "script, style, img, picture, source, video, audio, iframe, object, embed, link, meta, base, form, button, input, svg image, [src], [srcset], [style*='url']";

afterEach(cleanup);

describe("hostile text", () => {
  it.each([
    "<script>alert(1)</script>",
    "Hello <img src=x onerror=alert(1)> there",
    "<iframe src='https://example.com'></iframe>",
    "<a href='javascript:alert(1)' onclick='alert(1)'>click</a>",
    "<style>body{display:none}</style>",
    "<svg><script>alert(1)</script></svg>",
    "<form action='https://example.com'><input name=password></form>",
    "<!-- hidden from people, read by agents -->",
    "<details open ontoggle=alert(1)>x</details>",
  ])("shows HTML as the text it is: %s", (html) => {
    const container = show(html);
    expect(container.querySelector(DANGEROUS)).toBeNull();
    expect(container.querySelector("a, details")).toBeNull();
    expect(container.textContent).toContain(html.trim());
    const attributes = [...container.querySelectorAll("*")].flatMap((element) => element.getAttributeNames());
    expect(attributes.filter((name) => name.startsWith("on"))).toEqual([]);
  });

  it.each([
    "[x](javascript:alert(1))",
    "[x](JaVaScRiPt:alert(1))",
    "[x](java&#115;cript:alert(1))",
    "[x](&#x6a;avascript:alert(1))",
    "[x](<java\tscript:alert(1)>)",
    "[x](<&#1;javascript:alert(1)>)",
    "[x](vbscript:msgbox(1))",
    "[x](data:text/html;base64,PHNjcmlwdD4=)",
    "[x](blob:https://example.com/1)",
    "[x](file:///etc/passwd)",
    "[x][1]\n\n[1]: javascript:alert(1)",
    "<javascript:alert(1)>",
    // Pages of this dashboard: a link that says one thing and signs the reader out.
    "[x](/auth/logout)",
    "[x](//example.com)",
    "[x](#main)",
    "[x](?status=done)",
    "[x](https:evil)",
  ])("makes no link of %s", (text) => {
    expect(show(text).querySelector("a")).toBeNull();
  });

  it.each(["![cat](https://example.com/cat.png)", "![cat][1]\n\n[1]: https://example.com/cat.png"])(
    "loads no picture, and links to it instead: %s",
    (text) => {
      const container = show(text);
      expect(container.querySelector(DANGEROUS)).toBeNull();
      expect(linksOf(container)).toEqual([["Image: cat", "https://example.com/cat.png"]]);
    },
  );

  it("links no picture with an address that isn't safe", () => {
    const container = show("![cat](javascript:alert(1)) ![](data:image/svg+xml,x)");
    expect(container.querySelector(`a, ${DANGEROUS}`)).toBeNull();
    expect(container.textContent).toBe("Image: cat Image");
  });

  it("opens links to other sites without telling them where from", () => {
    const container = show("[docs](https://example.com) and <mailto:team@example.com> and http://example.com/a");
    expect(linksOf(container)).toEqual([
      ["docs", "https://example.com"],
      ["mailto:team@example.com", "mailto:team@example.com"],
      ["http://example.com/a", "http://example.com/a"],
    ]);
    container.querySelectorAll("a").forEach((link) => expect(link.rel).toBe("noopener noreferrer"));
  });

  it.each([
    ["See http://example.com/a.", "http://example.com/a"],
    ["(see HTTPS://example.com/a_(b)?)", "HTTPS://example.com/a_(b)"],
    ["**https://example.com/a**, and more", "https://example.com/a"],
    ["https://example.com/main/__tests__/__init__.py", "https://example.com/main/__tests__/__init__.py"],
    ["https://example.com/~sam/*a*b?x=1&y=(2)#c!", "https://example.com/~sam/*a*b?x=1&y=(2)#c"],
    ["https://example.com/`code`", "https://example.com/"],
    ["|a|b|\n|-|-|\n|https://example.com/a|b|", "https://example.com/a"],
  ])("finds the bare address in %s", (text, address) => {
    expect(linksOf(show(text))).toEqual([[address, address]]);
  });

  it.each([
    "xhttp://example.com",
    "http://",
    "http://?",
    "https:/example.com",
    "`http://example.com`",
    "me@example.com",
  ])("finds no address in %s", (text) => expect(show(text).querySelector("a")).toBeNull());

  it("keeps brackets that belong to an address", () => {
    expect(linksOf(show("[https://example.com/?a[]=1]"))).toEqual([
      ["https://example.com/?a[]=1", "https://example.com/?a%5B%5D=1"],
    ]);
  });

  it("never puts a link inside a link", () => {
    expect(linksOf(show("[https://example.com/a](https://example.com/b)"))).toEqual([
      ["https://example.com/a", "https://example.com/b"],
    ]);
    expect(linksOf(show("![https://example.com/a](https://example.com/b)"))).toEqual([
      ["Image: https://example.com/a", "https://example.com/b"],
    ]);
    expect(linksOf(show("[see https://example.com/a]"))).toEqual([["https://example.com/a", "https://example.com/a"]]);
  });

  it("repeats no id, whatever a text has in it", () => {
    const text = "A note[^1].\n\n[^1]: The note.\n\n# Heading";
    const container = show(text);
    expect(container.querySelector("[id]")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
  });

  // Each of these once kept the server busy for seconds, or ran it out of memory.
  it.each([
    ["quotes in quotes", ">".repeat(49_000)],
    ["lists in lists", `${"- ".repeat(24_000)}a`],
    ["numbered lists in lists", `${"1. ".repeat(16_000)}a`],
    ["ten lists in each other, many times", `${"- ".repeat(10)}a\n`.repeat(2_000)],
    ["emphasis that never closes", "*_a".repeat(16_000)],
    ["emphasis that closes the wrong way", "*a_ ".repeat(12_000)],
    ["pictures that never close", "![".repeat(24_000)],
    ["links that never close", "[a](".repeat(12_000)],
    ["a table of millions of cells", `${"|a".repeat(3_000)}\n${"|-".repeat(3_000)}\n${"|a\n".repeat(9_000)}`],
    ["headings under lines", "a\n-\n".repeat(12_000)],
    ["quotes after each other", "> a\n\n".repeat(9_000)],
    ["mentions", "@sam.r ".repeat(7_000)],
    ["an address with fifty thousand question marks", `http://a.b/${"?".repeat(49_980)}b`],
    ["an address with fifty thousand dots", `http://a.b/${".".repeat(49_980)}b`],
    ["an address with fifty thousand brackets", `http://a.b/${")".repeat(49_980)}b`],
    ["an address of nothing but closing marks", `http://a.b/${"?".repeat(49_980)}`],
    ["an address with brackets in brackets", `http://a.b/${"(".repeat(24_000)}${")".repeat(24_000)}`],
    ["thousands of short addresses", "http://a.b?! ".repeat(3_800)],
    ["the start of an address again and again", "http://".repeat(7_000)],
    ["addresses without a protocol", "www.a._".repeat(2_857)],
    ["a bracket before thousands of words", `[${"a ".repeat(24_990)}`],
    ["a bracket before thousands of h", `[${"h ".repeat(24_990)}`],
  ])("shows %s without holding up the server", (_, text) => {
    const startedAt = performance.now();
    expect(show(text, mentions).textContent).not.toBe("");
    // A tenth of this on its own. The tests share a busy machine.
    expect(performance.now() - startedAt).toBeLessThan(3_000);
  });

  it("still draws a long text that someone could have written", () => {
    const text = "## Step\n\nSee `code` and **bold** in [the docs](https://example.com).\n\n- [x] one\n- [ ] two\n\n";
    const container = show(text.repeat(120));
    expect(container.querySelectorAll("h3")).toHaveLength(120);
    expect(container.querySelectorAll("a")).toHaveLength(120);
  });

  const manyLists = `${"- ".repeat(2_900)}a${"\n".repeat(2_900)}b`;
  it.each([
    ["behind a byte order mark", `\uFEFF${manyLists}`],
    ["in a footnote", `[^a]: ${manyLists}`],
    ["in a footnote with a bracket in its name", `[^\\]]: ${manyLists}`],
    ["behind spaces that aren't spaces", `\u00a0\n\u2028\n${manyLists}`],
    ["with old line ends", manyLists.replaceAll("\n", "\r")],
    [
      "line by line, each five tabs deeper",
      Array.from({ length: 99 }, (_, line) => `${"\t".repeat(5 * line)}${"- ".repeat(10)}a`).join("\n"),
    ],
  ])("stops at once at thousands of lists in each other, %s, and shows the text", (_, text) => {
    const startedAt = performance.now();
    expect(show(text).textContent).toBe(text);
    expect(performance.now() - startedAt).toBeLessThan(1_000);
  });

  it("counts only the lists and quotes that are open", () => {
    const container = show("- a\n  - b\n\n> c\n\ntext\n\n".repeat(200));
    expect(container.querySelectorAll("blockquote")).toHaveLength(200);
    expect(container.querySelectorAll("ul ul")).toHaveLength(200);
    expect(show(`${"> ".repeat(20)}a`).querySelectorAll("blockquote")).toHaveLength(20);
    expect(show(`${"> ".repeat(21)}a`).querySelector("blockquote")).toBeNull();
  });

  it("shows a text it won't draw as it was typed", () => {
    const steps = Array.from({ length: 100 }, (_, step) => `${"  ".repeat(step)}- a`).join("\n");
    for (const text of [steps, `${">".repeat(5_000)} hello`]) expect(show(text).textContent).toBe(text);
  });
});

describe("a page of texts", () => {
  const table = `|a|b|c|d|e|f\n|-|-|-|-|-|-\n${"|a|b|c|d|e|f\n".repeat(1_400)}`;

  it("draws the first ones, and shows the rest as they were typed when it gets too much", () => {
    const drawn = chooseDrawn([...Array.from({ length: 20 }, () => table), "**Short**"]);
    expect(drawn.slice(0, 4)).toEqual([true, true, true, true]);
    expect(drawn.slice(4, 20)).not.toContain(true);
    expect(drawn[20]).toBe(true);
    const { container } = render(<Markdown text="**Short**" mentions={{ members: [], issues: [] }} isDrawn={false} />);
    expect(container.textContent).toBe("**Short**");
  });

  it("draws every one of twenty long comments someone could have written", () => {
    const text = "## Step\n\nSee `code` and **bold** in [the docs](https://example.com).\n\n- [x] one\n- [ ] two\n\n";
    expect(chooseDrawn(Array.from({ length: 20 }, () => text.repeat(20)))).not.toContain(false);
    const addresses = "See https://example.com/a_b and tell me\n".repeat(100);
    expect(chooseDrawn(Array.from({ length: 20 }, () => addresses))).not.toContain(false);
  });

  it.each([" https://a.b/?", " HTTP://a", " (http://a", "[](http://a"])(
    "draws only a few comments of nothing but %s, which would make a page of many megabytes",
    (address) => {
      const text = address.repeat(20_000 / address.length);
      expect(chooseDrawn(Array.from({ length: 20 }, () => text)).filter(Boolean).length).toBeLessThan(6);
    },
  );
});

describe("mentions", () => {
  it("become links where the tracker says who and what they are", () => {
    const container = show("Ask @sam.r, or @SAM.R. See EV-412.", mentions);
    expect(linksOf(container)).toEqual([
      ["@sam.r", `/issues?assignee=${SAM}`],
      ["@SAM.R", `/issues?assignee=${SAM}`],
      ["EV-412", "/issues/EV-412"],
    ]);
    expect(container.textContent).toBe("Ask @sam.r, or @SAM.R. See EV-412.");
    expect(screen.getByRole("link", { name: "EV-412" }).title).toBe("Save several photos (In Review)");
  });

  it("stay plain text when the tracker doesn't name them", () => {
    expect(show("Ask @sam.r about EV-412 and EV-999").querySelector("a")).toBeNull();
    expect(linksOf(show("@dana EV-999 @constructor EV-412", mentions))).toEqual([["EV-412", "/issues/EV-412"]]);
  });

  it("stay as they are in code, in links and in longer words", () => {
    const text = "`@sam.r EV-412` me@sam.r EV-412-save [EV-412](https://example.com)\n\n```\nEV-412\n```";
    expect(linksOf(show(text, mentions)).filter(([, href]) => href?.startsWith("/"))).toEqual([]);
  });

  it("work inside bold text, lists and headings", () => {
    expect(linksOf(show("# EV-412\n\n- **@sam.r**", mentions))).toHaveLength(2);
  });
});

describe("what people write", () => {
  it("keeps the line breaks of a comment", () => {
    expect(show("one\ntwo").querySelectorAll("br")).toHaveLength(1);
    expect(show("one  \ntwo").querySelectorAll("br")).toHaveLength(1);
  });

  it("says which boxes of a checklist are ticked, and offers none to tick", () => {
    show("- [x] Written\n- [ ] Tested");
    expect(screen.getByRole("img", { name: "Done:" })).toBeDefined();
    expect(screen.getByRole("img", { name: "To do:" })).toBeDefined();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("puts every heading under the title of its card", () => {
    show("# One\n\n###### Six");
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });
});
