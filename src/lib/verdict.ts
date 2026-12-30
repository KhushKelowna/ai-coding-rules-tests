/** What a suite is worth, from how its tests went on each copy of the page (REQ-CHECK). Pure. */
import { z } from "zod";
import { HOUSE_RULE_IDS, houseRules } from "./house-rules.ts";
import type { Story } from "./stories.ts";

export const VerdictSchema = z.object({
  tests: z.number().int(),
  /** Tests that fail on the correct page. */
  wrong: z.array(z.string()),
  caught: z.array(z.string()),
  missed: z.array(z.string()),
  /** Good tests that fail on the slower or the restyled copy. */
  falseAlarms: z.object({ slow: z.array(z.string()), restyled: z.array(z.string()) }),
  rules: z.record(z.enum(HOUSE_RULE_IDS), z.boolean()),
});
export type Verdict = z.infer<typeof VerdictSchema>;

type Outcome = Readonly<Record<string, Readonly<Record<string, boolean>>>>;

export function judge(story: Story, outcome: Outcome, files: Readonly<Record<string, string>>): Verdict {
  const correct = outcome["correct"] ?? {};
  const good = Object.keys(correct).filter((t) => correct[t]).sort();
  const failing = (copy: string) => good.filter((t) => outcome[copy]?.[t] === false);
  const caught = story.bugs.filter((b) => failing(`bug-${b.id}`).length > 0).map((b) => b.id);
  return {
    tests: Object.keys(correct).length,
    wrong: Object.keys(correct).filter((t) => !correct[t]).sort(),
    caught,
    missed: story.bugs.map((b) => b.id).filter((id) => !caught.includes(id)),
    falseAlarms: { slow: failing("slow"), restyled: failing("restyled") },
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
