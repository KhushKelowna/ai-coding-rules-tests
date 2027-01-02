/** What a suite is worth, from how its tests went on each copy of the page (REQ-CHECK). Pure. */
import { z } from "zod";
import { HOUSE_RULE_IDS, houseRules } from "./house-rules.ts";
import type { Story } from "./stories.ts";

export const VerdictSchema = z.object({
  tests: z.number().int(),
  /** Tests that fail on the correct page, in any run. */
  wrong: z.array(z.string()),
  caught: z.array(z.string()),
  missed: z.array(z.string()),
  /** Good tests that fail on the slower or the restyled copy. */
  falseAlarms: z.object({ slow: z.array(z.string()), restyled: z.array(z.string()) }),
  rules: z.record(z.enum(HOUSE_RULE_IDS), z.boolean()),
});
export type Verdict = z.infer<typeof VerdictSchema>;

/** For each copy and test, whether it passed in each run. */
export type Outcome = Readonly<Record<string, Readonly<Record<string, readonly boolean[]>>>>;
/** Some tests depend on timing. Every test runs this often on every copy (REQ-CHECK-007). */
export const RUNS = 3;

/** The runs of two rounds together. */
export function mergeRuns(a: Outcome, b: Outcome): Outcome {
  return Object.fromEntries(Object.entries(a).map(([copy, tests]) => [copy, Object.fromEntries(Object.entries(tests).map(([test, runs]) => [test, [...runs, ...(b[copy]?.[test] ?? [])]]))]));
}

export function judge(story: Story, outcome: Outcome, files: Readonly<Record<string, string>>): Verdict {
  const correct = outcome["correct"] ?? {};
  const names = Object.keys(correct).sort();
  const good = names.filter((t) => correct[t]?.every(Boolean));
  const passes = (copy: string, test: string) => outcome[copy]?.[test] ?? [];
  // Luck is never credit: a bug counts when the same good test fails on it every time.
  const catches = (bug: string) => good.some((t) => passes(`bug-${bug}`, t).length === RUNS && !passes(`bug-${bug}`, t).some(Boolean));
  // One failure on a correct page is already a false alarm.
  const alarms = (copy: string) => good.filter((t) => passes(copy, t).includes(false));
  const caught = story.bugs.filter((b) => catches(b.id)).map((b) => b.id);
  return {
    tests: names.length,
    wrong: names.filter((t) => !good.includes(t)),
    caught,
    missed: story.bugs.map((b) => b.id).filter((id) => !caught.includes(id)),
    falseAlarms: { slow: alarms("slow"), restyled: alarms("restyled") },
    rules: houseRules(story, files),
  };
}

export const MEASURES = ["bugs", "holdsUp", "rules"] as const;
export type Measure = (typeof MEASURES)[number];

/** The three measures, each from 0 to 1. */
export function measures(verdict: Verdict): Record<Measure, number> {
  const bugs = verdict.caught.length / (verdict.caught.length + verdict.missed.length);
  const shaky = new Set([...verdict.wrong, ...verdict.falseAlarms.slow, ...verdict.falseAlarms.restyled]);
  const rules = Object.values(verdict.rules);
  return {
    bugs,
    // No tests at all hold nothing up.
    holdsUp: verdict.tests === 0 ? 0 : (verdict.tests - shaky.size) / verdict.tests,
    rules: rules.filter(Boolean).length / rules.length,
  };
}
