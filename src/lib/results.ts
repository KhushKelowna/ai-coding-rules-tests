/** Averages for the results page and the logs (REQ-SITE-001). Pure. */
import { HOUSE_RULE_IDS, type HouseRuleId } from "./house-rules.ts";
import type { Session } from "./session.ts";
import { STORY_IDS } from "./stories.ts";
import { MEASURES, measures, type Measure } from "./verdict.ts";

export interface Averages {
  sessions: number;
  measures: Record<Measure, number>;
  tests: number;
  turns: number;
  minutes: number;
  listPriceUsd: number;
  /** In what share of the sessions each house rule was kept. */
  rules: Record<HouseRuleId, number>;
  /** For each planted bug, as `story/bug`, in how many sessions it was caught. */
  caught: Record<string, number>;
}
const mean = (values: readonly number[]) => (values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length);

/** Each story counts the same. Null without sessions. */
export function averages(sessions: readonly Session[]): Averages | null {
  if (sessions.length === 0) return null;
  const over = (pick: (s: Session) => number) => mean(STORY_IDS.map((id) => sessions.filter((s) => s.story === id)).filter((some) => some.length > 0).map((some) => mean(some.map(pick))));
  const caught: Record<string, number> = {};
  for (const s of sessions) for (const bug of s.verdict.caught) caught[`${s.story}/${bug}`] = (caught[`${s.story}/${bug}`] ?? 0) + 1;
  return {
    sessions: sessions.length,
    measures: Object.fromEntries(MEASURES.map((m) => [m, over((s) => measures(s.verdict)[m])])) as Record<Measure, number>,
    tests: over((s) => s.verdict.tests),
    turns: over((s) => s.turns),
    minutes: over((s) => s.durationMs / 60_000),
    listPriceUsd: over((s) => s.listPriceUsd),
    rules: Object.fromEntries(HOUSE_RULE_IDS.map((id) => [id, over((s) => (s.verdict.rules[id] ? 1 : 0))])) as Record<HouseRuleId, number>,
    caught,
  };
}
