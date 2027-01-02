import { describe, expect, it } from "vitest";
import { houseRules, type HouseRuleId } from "./house-rules.ts";
import { storyOf } from "./stories.ts";

const story = { ...storyOf("search"), criteria: 2 };
const page = 'export class P { a; constructor(page) { this.a = page.getByTestId("a"); } }';
const suite = (body = "await expect(p.a).toBeVisible();", details = '{ tag: "@search" }', first = "SEARCH-1: one") =>
  `import { TOOLS } from "../data/tools.ts";\ntest("${first}", ${details}, async ({ page }) => { ${body} });\ntest("SEARCH-2: two", ${details}, async () => {});`;
const broken = (tests: string, pages: string | null = page) => {
  const kept = houseRules(story, { "tests/a.spec.ts": tests, ...(pages === null ? {} : { "pages/p.ts": pages }) });
  return (Object.keys(kept) as HouseRuleId[]).filter((id) => !kept[id]);
};

describe("REQ-CHECK-004: house rules", () => {
  it("a tidy suite keeps them all", () => expect(broken(suite())).toEqual([]));
  it.each<[string, string, string | null, HouseRuleId[]]>([
    ["a title without an id", suite(undefined, undefined, "one"), page, ["titles"]],
    ["a title with two ids", suite(undefined, undefined, "SEARCH-1: one, SEARCH-2"), page, ["titles"]],
    ["a criterion without a test", suite(undefined, undefined, "SEARCH-2: again"), page, ["titles"]],
    ["no tag", suite(undefined, "{}"), page, ["one-tag"]],
    ["a second tag", suite(undefined, '{ tag: ["@search", "@smoke"] }'), page, ["one-tag"]],
    ["a locator in a test", suite('await page.getByTestId("a").click();'), page, ["page-object"]],
    ["no page object", suite('await page.getByTestId("a").click();'), null, ["page-object"]],
    ["a check in a page object", suite(), `${page} export const seen = (p) => expect(p.a).toBeVisible();`, ["checks-in-tests"]],
    ["finding by role", suite(), page.replace("getByTestId", "getByRole"), ["test-ids"]],
    ["a fixed wait", suite("await page.waitForTimeout(500);"), page, ["no-waits"]],
    ["a typed-in tool", suite('await p.search("claw hammer");'), page, ["shared-data"]],
    ["a loop", suite("for (const t of TOOLS) await p.find(t);"), page, ["no-branches"]],
    ["forEach", suite("TOOLS.forEach((t) => p.find(t));"), page, ["no-branches"]],
  ])("%s", (_, tests, pages, expected) => expect(broken(tests, pages)).toEqual(expected));

  it("accepts a tag from a constant or a describe, and a tool's name in a title", () => {
    expect(broken(`const tag = "@search";\n${suite(undefined, "{ tag }")}`)).toEqual([]);
    expect(broken(`test.describe("Search", { tag: "@search" }, () => { ${suite(undefined, "{}").split("\n").slice(1).join("\n")} });`)).toEqual([]);
    expect(broken(suite(undefined, undefined, "SEARCH-1: finds Claw Hammer"))).toEqual([]);
  });
  it("no tests keep no rules", () => expect(broken("")).toHaveLength(8));
});
