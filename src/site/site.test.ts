import { expect, it } from "vitest";
import { HOUSE_RULE_IDS } from "../lib/house-rules.ts";
import { hashOf, planJobs, type Session } from "../lib/session.ts";
import { storyOf } from "../lib/stories.ts";
import type { Verdict } from "../lib/verdict.ts";
import { page, rowsOf, selfTest, type Rules } from "./site.ts";

const rules: Rules = { none: null, vague: "v", clear: "c <b>", long: "l", quick: "q" };
const sessions = planJobs({ model: "claude-haiku-5-5", repeats: 3, rules }).map((job): Session => {
  const ids = storyOf(job.story).bugs.map((b) => b.id);
  const n = job.rules === "quick" ? 2 : 5;
  const verdict: Verdict = { tests: 4, wrong: [], caught: ids.slice(0, n), missed: ids.slice(n), falseAlarms: { slow: [], restyled: [] }, rules: Object.fromEntries(HOUSE_RULE_IDS.map((id) => [id, job.rules !== "none"])) as Verdict["rules"] };
  return { ...job, startedAt: "", brief: 1, claudeCode: "", turns: 1, testRuns: 1, durationMs: 60_000, tokens: { input: 0, cached: 0, output: 0 }, listPriceUsd: 0.1, summary: "", files: { "tests/borrow.spec.ts": "a < b" }, verdict };
});

it("REQ-SITE-001: every number comes from the sessions", () => {
  const html = page(sessions, rules, ["claude-haiku-5-5"], { title: "T", lead: "L", takeaways: [] }, "");
  expect(html).toContain("<b class=\"n\">83%</b>");
  expect(html).toContain("<b>Bugs caught</b> 83% → 33%");
  expect(html.match(/✕ Blocked/g)).toHaveLength(1);
  expect(html).toContain("a &lt; b");
  expect(html).toContain("What this doesn’t show");
});
it("REQ-RULES-003: sessions of an older text are left out", () => {
  expect(rowsOf(sessions, { ...rules, clear: "new" }, "claude-haiku-5-5").map((r) => r.set)).toEqual(["none", "vague", "long", "quick"]);
  expect(hashOf("new")).not.toBe(hashOf("c <b>"));
});
it("REQ-GATE-005: identical repeats are never a difference", () => {
  expect(selfTest(rowsOf(sessions, rules, "claude-haiku-5-5"))).toEqual({ pairs: 45, wrong: 0 });
});
