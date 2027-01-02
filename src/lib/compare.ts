/** Compares two rule files on their sessions, and decides whether the new one may replace the old (REQ-GATE). Pure. */
import type { Session } from "./session.ts";
import { STORY_IDS } from "./stories.ts";
import { MEASURES, measures, type Measure } from "./verdict.ts";

export const CHANCE = 0.02;
export const SMALLEST = 0.05;
export const PER_STORY = 3;
const SHUFFLES = 5_000;

/** One list of scores for each story. */
type Strata = readonly (readonly number[])[];
const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
/** Stories count the same, however many sessions each has. */
const difference = (a: Strata, b: Strata) => mean(a.map((scores, i) => mean(b[i] ?? []) - mean(scores)));

/** Repeatable random numbers (mulberry32), so the gate always answers the same. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** How often sessions dealt out by chance, within each story, differ at least this much in this direction. */
export function chanceOf(a: Strata, b: Strata): { difference: number; worse: number; better: number } {
  const observed = difference(a, b);
  const next = random(20_270_320);
  let worse = 0;
  let better = 0;
  for (let n = 0; n < SHUFFLES; n++) {
    const left: number[][] = [];
    const right: number[][] = [];
    a.forEach((scores, i) => {
      const all = [...scores, ...(b[i] ?? [])];
      for (let j = all.length - 1; j > 0; j--) {
        const k = Math.floor(next() * (j + 1));
        [all[j], all[k]] = [all[k] as number, all[j] as number];
      }
      left.push(all.slice(0, scores.length));
      right.push(all.slice(scores.length));
    });
    const dealt = difference(left, right);
    if (dealt <= observed + 1e-9) worse += 1;
    if (dealt >= observed - 1e-9) better += 1;
  }
  return { difference: observed, worse: (worse + 1) / (SHUFFLES + 1), better: (better + 1) / (SHUFFLES + 1) };
}

export interface Change {
  measure: Measure;
  before: number;
  after: number;
  result: "better" | "worse" | "no clear difference";
  /** How often chance alone gives a difference like this one. */
  chance: number;
}

/** Null when a story has no session on one of the sides. */
export function compareRules(before: readonly Session[], after: readonly Session[]): Change[] | null {
  const strata = (sessions: readonly Session[], m: Measure) => STORY_IDS.map((story) => sessions.filter((s) => s.story === story).map((s) => measures(s.verdict)[m]));
  if (fewest(before) === 0 || fewest(after) === 0) return null;
  return MEASURES.map((measure) => {
    const [a, b] = [strata(before, measure), strata(after, measure)];
    const { difference: change, worse, better } = chanceOf(a, b);
    const clear = (p: number) => p < CHANCE && Math.abs(change) >= SMALLEST - 1e-9;
    const result = change < 0 && clear(worse) ? "worse" : change > 0 && clear(better) ? "better" : "no clear difference";
    return { measure, before: mean(a.map(mean)), after: mean(b.map(mean)), result, chance: change < 0 ? worse : better };
  });
}

/** Sessions of the story that has the fewest. */
export const fewest = (sessions: readonly Session[]): number => Math.min(...STORY_IDS.map((story) => sessions.filter((s) => s.story === story).length));

export interface GateResult {
  pass: boolean;
  why: string;
  changes: Change[];
}

export function gate(before: readonly Session[], after: readonly Session[]): GateResult {
  const short = [[before, "current"], [after, "new"]] as const;
  for (const [sessions, name] of short) {
    if (fewest(sessions) < PER_STORY) return { pass: false, why: `Not measured: the ${name} rules have ${fewest(sessions)} of the ${PER_STORY} sessions needed for each story.`, changes: [] };
  }
  const changes = compareRules(before, after) ?? [];
  const worse = changes.filter((c) => c.result === "worse");
  return { pass: worse.length === 0, why: worse.length === 0 ? "Not worse on any measure." : `Worse on ${worse.map((c) => MEASURE_NAMES[c.measure]).join(" and ")}.`, changes };
}

export const MEASURE_NAMES: Record<Measure, string> = { bugs: "bugs caught", holdsUp: "tests that hold up", rules: "house rules kept" };
export const percent = (value: number): string => `${Math.round(value * 100)}%`;

export function gateText({ pass, why, changes }: GateResult): string {
  return [
    `${pass ? "PASS" : "BLOCKED"}: ${why}`,
    ...(changes.length === 0 ? [] : ["", "| Measure | Current rules | New rules | Result | Chance of this by luck |", "| --- | --- | --- | --- | --- |"]),
    ...changes.map((c) => `| ${MEASURE_NAMES[c.measure]} | ${percent(c.before)} | ${percent(c.after)} | ${c.result} | ${c.chance < 0.001 ? "under 0.1%" : `${(c.chance * 100).toFixed(1)}%`} |`),
    "",
  ].join("\n");
}
