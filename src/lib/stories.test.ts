import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { copiesOf, criteriaOf, pageCopy, replaceOnce, restyle, STORIES } from "./stories.ts";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

describe.each(STORIES)("$id", (story) => {
  const source = read(`app/${story.id}.html`);
  const spec = read(`project/specs/${story.id}.md`);

  it("REQ-TASK-001: the spec has every criterion, and no other", () => {
    expect([...new Set(spec.match(/\*\*[A-Z]+-\d+\*\*/g))]).toEqual(criteriaOf(story).map((id) => `**${id}**`));
  });
  it("REQ-CHECK-002: every planted bug changes the page and breaks a criterion of this story", () => {
    const copies = copiesOf(story).map((copy) => pageCopy(source, story, copy));
    expect(new Set(copies).size).toBe(copies.length);
    for (const bug of story.bugs) expect(criteriaOf(story)).toContain(bug.breaks);
  });
  it("REQ-CHECK-003: the restyled page keeps every test id", () => {
    const ids = (html: string) => html.match(/data-testid=\\?"[^"]+"/g);
    expect(ids(restyle(source))).toEqual(ids(source));
    expect(restyle(source)).not.toMatch(/class="(page|note|list)"/);
  });
  it("REQ-TASK-003: the spec names every test id on the page", () => {
    for (const [, id] of source.matchAll(/data-testid="([a-z-]+)"/g)) expect(spec).toContain(`\`${id}\``);
  });
});

it("refuses a change that is not in the page exactly once", () => {
  expect(() => replaceOnce("aa", "a", "b")).toThrow("2 times");
  expect(() => replaceOnce("a", "x", "b")).toThrow("0 times");
});

it("REQ-RULES-002: long and quick contain every line of clear", () => {
  const clear = read("rules/clear.md").split("\n").filter((line) => line && !line.startsWith("##"));
  for (const name of ["long", "quick"]) {
    const lines = read(`rules/${name}.md`).split("\n");
    expect(clear.filter((line) => !lines.includes(line))).toEqual([]);
  }
});
