/**
 * Prints the results of the saved sessions. With --check, runs every session's tests again and compares (REQ-CHECK-006).
 *
 *   npm run score [-- --check [--shard 1/4]]
 *   npm run score -- --update [--shard 1/4]   after a hidden check changed: saves the new results
 */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { MODELS, RULE_SETS } from "../src/lib/brief.ts";
import { MEASURE_NAMES, percent } from "../src/lib/compare.ts";
import { hashOf, jobPath } from "../src/lib/session.ts";
import { storyOf } from "../src/lib/stories.ts";
import { MEASURES } from "../src/lib/verdict.ts";
import { averages } from "../src/lib/results.ts";
import { checkSuite } from "../src/run/check-suite.ts";
import { at, readRules, readSessions } from "./files.ts";

const { values } = parseArgs({ options: { check: { type: "boolean", default: false }, shard: { type: "string", default: "1/1" }, update: { type: "boolean", default: false } } });
const sessions = await readSessions();
const rules = await readRules(RULE_SETS);

for (const model of MODELS) {
  const mine = sessions.filter((s) => s.model === model);
  if (mine.length === 0) continue;
  console.log(`\n${model}\n| Rules | Sessions | ${MEASURES.map((m) => MEASURE_NAMES[m]).join(" | ")} | List price | Minutes |\n| --- | --- | --- | --- | --- | --- | --- |`);
  for (const name of RULE_SETS) {
    const set = averages(mine.filter((s) => s.rulesHash === hashOf(rules[name] ?? null)));
    if (set) console.log(`| ${name} | ${set.sessions} | ${MEASURES.map((m) => percent(set.measures[m])).join(" | ")} | $${set.listPriceUsd.toFixed(3)} | ${set.minutes.toFixed(1)} |`);
  }
}

/** Sessions whose tests depend on timing can come out differently. More than this many means that something changed. */
const UNSTEADY = 0.1;

if (values.check || values.update) {
  const [shard = 1, of = 1] = values.shard.split("/").map(Number);
  const mine = sessions.filter((_, i) => i % of === shard - 1);
  let different = 0;
  for (const session of mine) {
    const verdict = await checkSuite(storyOf(session.story), session.files);
    const [saved, now] = [session.verdict, verdict].map((v) => JSON.stringify(v));
    if (saved === now) continue;
    different += 1;
    console.log(`\n${jobPath(session)}\n  saved ${saved}\n  now   ${now}`);
    // Only the result changes. The files the agent wrote are the record.
    if (values.update) await writeFile(at(`sessions/${jobPath(session)}`), `${JSON.stringify({ ...session, verdict }, null, 1)}\n`);
  }
  console.log(`\n${mine.length - different} of ${mine.length} sessions checked again give the same result.`);
  if (values.check && different > Math.max(1, mine.length * UNSTEADY)) process.exitCode = 1;
}
