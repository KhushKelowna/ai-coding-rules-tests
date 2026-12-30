/**
 * Prints the results of the saved sessions. With --check, runs every session's tests again and compares (REQ-CHECK-006).
 *
 *   npm run score [-- --check [--shard 1/4]]
 */
import { parseArgs } from "node:util";
import { MODELS, RULE_SETS } from "../src/lib/brief.ts";
import { MEASURE_NAMES, percent } from "../src/lib/compare.ts";
import { hashOf, jobPath } from "../src/lib/session.ts";
import { storyOf } from "../src/lib/stories.ts";
import { MEASURES } from "../src/lib/verdict.ts";
import { averages } from "../src/lib/results.ts";
import { checkSuite } from "../src/run/check-suite.ts";
import { readRules, readSessions } from "./files.ts";

const { values } = parseArgs({ options: { check: { type: "boolean", default: false }, shard: { type: "string", default: "1/1" } } });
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

if (values.check) {
  const [shard = 1, of = 1] = values.shard.split("/").map(Number);
  const mine = sessions.filter((_, i) => i % of === shard - 1);
  let different = 0;
  for (const session of mine) {
    const saved = JSON.stringify(session.verdict);
    let again = "";
    // A slow machine can fail a test once. A real difference shows every time.
    for (let attempt = 0; attempt < 3 && again !== saved; attempt++) again = JSON.stringify(await checkSuite(storyOf(session.story), session.files));
    if (again === saved) continue;
    different += 1;
    console.log(`\n${jobPath(session)}\n  saved ${saved}\n  now   ${again}`);
  }
  console.log(`\n${mine.length - different} of ${mine.length} sessions checked again give the same result.`);
  if (different > 0) process.exitCode = 1;
}
