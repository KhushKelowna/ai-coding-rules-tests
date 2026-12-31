/**
 * The words that depend on the results (REQ-SITE-003). Written by hand after reading them. Numbers are filled in from the
 * sessions, and a sentence whose finding no longer holds stops the build.
 */
import type { Model, RuleSet } from "../lib/brief.ts";
import { compareRules, percent, type Change } from "../lib/compare.ts";
import type { Session } from "../lib/session.ts";
import type { Measure } from "../lib/verdict.ts";
import { rowsOf, type Copy, type Rules } from "./site.ts";

const HAIKU: Model = "claude-haiku-5-5";
const SONNET: Model = "claude-sonnet-5-6";

export function copyOf(sessions: readonly Session[], rules: Rules, models: readonly Model[]): Copy {
  if (models[0] !== HAIKU || !models.includes(SONNET)) throw new Error("The words on the page are about Haiku and Sonnet, and one of them has no full set of sessions.");
  const rows = (model: Model) => rowsOf(sessions, rules, model);
  const of = (model: Model, set: RuleSet) => {
    const row = rows(model).find((r) => r.set === set);
    if (!row) throw new Error(`No sessions for ${model} with ${set}`);
    return row;
  };
  /** Both sides of a comparison, once the result is what the sentence says it is. */
  const claim = (model: Model, from: RuleSet, to: RuleSet, measure: Measure, result: Change["result"]) => {
    const change = compareRules(of(model, from).sessions, of(model, to).sessions)?.find((c) => c.measure === measure);
    if (!change || change.result !== result) throw new Error(`The page says ${from} to ${to} is "${result}" on ${measure} with ${model}, but it is "${change?.result ?? "not measured"}".`);
    return `${percent(change.before)} to ${percent(change.after)}`;
  };
  const rate = (model: Model, set: RuleSet, measure: Measure) => percent(of(model, set).avg.measures[measure]);

  const style = claim(HAIKU, "none", "clear", "rules", "better");
  claim(SONNET, "none", "clear", "rules", "better");
  for (const model of [HAIKU, SONNET]) claim(model, "none", "vague", "rules", "no clear difference");
  const clearHelps = claim(HAIKU, "none", "clear", "bugs", "better");
  claim(HAIKU, "none", "vague", "bugs", "better");
  claim(HAIKU, "vague", "clear", "bugs", "no clear difference");
  claim(SONNET, "none", "clear", "bugs", "no clear difference");
  const quick = claim(SONNET, "clear", "quick", "bugs", "worse");
  const quickHaiku = claim(HAIKU, "clear", "quick", "bugs", "no clear difference");
  const long = claim(SONNET, "clear", "long", "bugs", "worse");
  claim(HAIKU, "clear", "long", "bugs", "no clear difference");

  const quickSuites = [HAIKU, SONNET].flatMap((m) => of(m, "quick").sessions);
  if (quickSuites.some((s) => s.verdict.tests <= 3)) throw new Error("A suite with at most 3 tests exists, so the page's sentence about them is wrong.");
  const join = sessions.filter((s) => s.story === "join" && models.includes(s.model));
  const saw = join.filter((s) => s.verdict.caught.includes("no-dot")).length;

  return {
    title: "Clear rules fixed the style. Bugs were harder.",
    lead: "Teams give their AI coding agent a file of rules, CLAUDE.md. I gave Claude five versions of one, had it write browser tests for the same six pages, and checked the tests against 36 bugs it didn’t know about.",
    takeaways: [
      `<b>Specific rules get followed.</b> House rules kept went from ${style} with Claude Haiku, and Sonnet did the same. General advice such as “follow best practices” changed nothing there.`,
      `<b>Rules helped the smaller model find more bugs.</b> Haiku went from ${clearHelps} of bugs with the clear rules, and the vague file did as well. Sonnet already caught ${rate(SONNET, "none", "bugs")} without any rules, and the clear ones made no clear difference.`,
      `<b>One friendly sentence made the tests weaker.</b> “At most 3 tests for a story” took Sonnet from ${quick} of bugs. Haiku went from ${quickHaiku}, which could still be luck. Claude never kept to 3: all ${quickSuites.length} suites had more. Another rule asks for a test for every criterion.`,
      `<b>A long handbook has a price.</b> The same rules inside 200 lines were still kept, but Sonnet’s bugs caught went from ${long}. For Haiku the difference was too small to call.`,
      `<b>The most useful rule was missing from every file.</b> The Join page keeps its error messages in the page, hidden. Most suites checked a message’s words but not that it was visible, and that check passes when no message appears. Only ${saw} of ${join.length} suites noticed that an email without a dot was accepted. “Check that a message is visible before you check its words” is the rule I would add.`,
      "<b>Measure with the model your team uses.</b> The check below allows the “at most 3 tests” line when Haiku does the work and blocks it when Sonnet does.",
    ],
  };
}
