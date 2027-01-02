import { describe, expect, it } from "vitest";
import { chanceOf, compareRules, gate, gateText } from "./compare.ts";
import { HOUSE_RULE_IDS } from "./house-rules.ts";
import { averages } from "./results.ts";
import { hashOf, jobPath, planJobs, type Session } from "./session.ts";
import { STORY_IDS } from "./stories.ts";
import { judge, measures, type Verdict } from "./verdict.ts";

const verdict = (caught: number, kept = 8): Verdict => ({
  tests: 4, wrong: [], caught: Array.from({ length: caught }, (_, i) => `b${i}`), missed: Array.from({ length: 6 - caught }, (_, i) => `m${i}`),
  falseAlarms: { slow: [], restyled: [] }, rules: Object.fromEntries(HOUSE_RULE_IDS.map((id, i) => [id, i < kept])) as Verdict["rules"],
});
const sessions = (caught: readonly number[], kept = 8): Session[] =>
  STORY_IDS.flatMap((story) => caught.map((n, i): Session => ({
    rules: "x", rulesHash: "x", story, model: "claude-haiku-5-5", repeat: i + 1, startedAt: "", brief: 1, claudeCode: "", turns: 1, testRuns: 1, durationMs: 60_000,
    tokens: { input: 0, cached: 0, output: 0 }, listPriceUsd: 0.1, summary: "", files: {}, verdict: verdict(n, kept),
  })));

describe("REQ-GATE: comparing rules", () => {
  it("REQ-GATE-003: blocks rules that catch fewer bugs", () => {
    const result = gate(sessions([5, 6, 5]), sessions([3, 4, 3]));
    expect(result).toMatchObject({ pass: false, why: "Worse on bugs caught." });
    expect(gateText(result)).toContain("| bugs caught | 89% | 56% | worse | under 0.1% |");
  });
  it("REQ-GATE-003: blocks rules that lose a house rule, even when bugs improve", () => {
    expect(gate(sessions([3, 3, 4], 8), sessions([6, 6, 6], 6))).toMatchObject({ pass: false, why: "Worse on house rules kept." });
  });
  it("REQ-GATE-003: blocks rules that were not measured enough, on either side", () => {
    expect(gate(sessions([5, 5, 5]), sessions([5, 5])).why).toContain("the new rules have 2 of the 3");
    expect(gate([], sessions([5, 5, 5])).why).toContain("the current rules have 0 of the 3");
  });
  it("REQ-GATE-002: passes better rules and says so", () => {
    const result = gate(sessions([3, 4, 3]), sessions([5, 6, 5]));
    expect(result.pass).toBe(true);
    expect(result.changes.map((c) => c.result)).toEqual(["better", "no clear difference", "no clear difference"]);
  });
  it("REQ-GATE-002: noise is no clear difference", () => {
    expect(compareRules(sessions([4, 6, 5]), sessions([5, 4, 5]))?.every((c) => c.result === "no clear difference")).toBe(true);
  });
  it("REQ-GATE-002: a sure but tiny difference does not count", () => {
    const flat = (value: number) => STORY_IDS.map(() => [value, value, value]);
    expect(chanceOf(flat(0.9), flat(0.87)).worse).toBeLessThan(0.02);
  });
  it("gives the same answer every time", () => {
    expect(chanceOf([[1, 0, 1]], [[0, 0, 1]])).toEqual(chanceOf([[1, 0, 1]], [[0, 0, 1]]));
  });
});

describe("REQ-CHECK: verdicts", () => {
  const yes = [true, true, true];
  const no = [false, false, false];
  const story = { id: "search", title: "", prefix: "SEARCH", criteria: 1, bugs: [{ id: "x", breaks: "SEARCH-1", what: "", find: "", put: "" }, { id: "y", breaks: "SEARCH-1", what: "", find: "", put: "" }] } as const;
  it("REQ-CHECK-002: only a test that passes on the correct page can catch a bug", () => {
    const v = judge(story, { correct: { good: yes, bad: no }, slow: { good: yes, bad: no }, restyled: { good: no, bad: no }, "bug-x": { good: no, bad: no }, "bug-y": { good: yes, bad: no } }, {});
    expect(v).toMatchObject({ tests: 2, wrong: ["bad"], caught: ["x"], missed: ["y"], falseAlarms: { slow: [], restyled: ["good"] } });
    expect(measures(v)).toEqual({ bugs: 0.5, holdsUp: 0, rules: 0 });
  });
  it("REQ-CHECK-007: a test that fails now and then is wrong, a false alarm, and never catches a bug", () => {
    const sometimes = [true, false, true];
    expect(judge(story, { correct: { a: sometimes }, "bug-x": { a: no } }, {})).toMatchObject({ wrong: ["a"], caught: [] });
    expect(judge(story, { correct: { a: yes }, slow: { a: sometimes }, "bug-x": { a: sometimes }, "bug-y": { a: no } }, {})).toMatchObject({ wrong: [], caught: ["y"], falseAlarms: { slow: ["a"] } });
  });
  it("REQ-CHECK-001: no tests is worth nothing", () => expect(measures(judge(story, {}, {}))).toEqual({ bugs: 0, holdsUp: 0, rules: 0 }));
});

describe("REQ-RUN: planning", () => {
  it("REQ-RUN-001: every rule file does a story before the next story starts", () => {
    const jobs = planJobs({ model: "claude-haiku-5-5", repeats: 2, rules: { clear: "a", none: null } });
    expect(jobs).toHaveLength(24);
    expect(jobs.slice(0, 3).map((j) => `${j.rules} ${j.story}`)).toEqual(["none search", "clear search", "none borrow"]);
  });
  it("REQ-RULES-003: edited rules get a new file name", () => {
    const path = (text: string) => jobPath({ rules: "clear", rulesHash: hashOf(text), story: "search", model: "claude-haiku-5-5", repeat: 1 });
    expect(path("a")).not.toBe(path("b"));
  });
  it("REQ-SITE-001: averages count each story once", () => {
    const uneven = [...sessions([6]), ...sessions([0, 0, 0]).filter((s) => s.story === "search")];
    expect(averages(uneven)?.measures.bugs).toBeCloseTo((0.25 + 5) / 6);
    expect(averages([])).toBeNull();
  });
});
