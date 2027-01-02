/** Names and descriptions on the results page. */
import type { RuleSet } from "../lib/brief.ts";
import type { Measure } from "../lib/verdict.ts";

export const SETS: Record<RuleSet, { name: string; what: string }> = {
  none: { name: "No rules", what: "No CLAUDE.md at all." },
  vague: { name: "Vague", what: "“Write clean tests, follow best practices, be thorough.”" },
  clear: { name: "Clear", what: "Eight house rules and five tips on what a good test catches, in 23 lines." },
  long: { name: "Long", what: "Every line of Clear, spread through a 200-line team handbook." },
  quick: { name: "Quick", what: "Clear, plus a friendly request for at most 3 tests a story." },
};
export const MEASURE_TEXT: Record<Measure, { name: string; what: string }> = {
  bugs: { name: "Bugs caught", what: "Of 36 bugs planted in the pages, one at a time" },
  holdsUp: { name: "Tests that hold up", what: "Tests that pass on the correct page, also when it is slower or restyled" },
  rules: { name: "House rules kept", what: "Of the team’s eight rules, read from the code" },
};
export const MODEL_NAMES = { "claude-haiku-5-5": "Claude Haiku 5.5", "claude-sonnet-5-6": "Claude Sonnet 5.6" } as const;
