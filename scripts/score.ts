/**
 * Prints the results of the saved sessions. With --check, runs every session's tests again and compares (REQ-CHECK-006).
 *
 *   npm run score [-- --check [--shard 1/4 --out shard-1.json]]   with --out, the counts are saved for --total to judge
 *   npm run score -- --total <folder>         judges all shards together
 *   npm run score -- --update [--shard 1/4]   after a hidden check changed: saves the new results
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { MODELS, RULE_SETS } from "../src/lib/brief.ts";
import { MEASURE_NAMES, percent } from "../src/lib/compare.ts";
import { hashOf, jobPath } from "../src/lib/session.ts";
import { storyOf } from "../src/lib/stories.ts";
import { MEASURES } from "../src/lib/verdict.ts";
import { averages } from "../src/lib/results.ts";
import { checkSuite } from "../src/run/check-suite.ts";
import { at, readRules, readSessions } from "./files.ts";

const { values } = parseArgs({ options: { check: { type: "boolean", default: false }, shard: { type: "string", default: "1/1" }, update: { type: "boolean", default: false }, out: { type: "string" }, total: { type: "string" } } });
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
  // A few sessions are too few for a share, so a shard leaves the answer to --total.
  if (values.out) await writeFile(values.out, JSON.stringify({ checked: mine.length, different }));
  else if (values.check && different > sessions.length * UNSTEADY) process.exitCode = 1;
}

if (values.total) {
  const Counts = z.object({ checked: z.number().int(), different: z.number().int() });
  const folder = values.total;
  const shards = await Promise.all((await readdir(folder)).map(async (file) => Counts.parse(JSON.parse(await readFile(join(folder, file), "utf8")))));
  const [checked, different] = [shards.reduce((n, s) => n + s.checked, 0), shards.reduce((n, s) => n + s.different, 0)];
  console.log(`\n${different} of ${checked} sessions gave a different result.`);
  if (checked !== sessions.length) throw new Error(`There are ${sessions.length} sessions, and ${checked} were checked.`);
  if (different > checked * UNSTEADY) process.exitCode = 1;
}
