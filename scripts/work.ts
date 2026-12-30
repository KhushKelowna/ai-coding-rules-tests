/**
 * Runs the sessions that are missing and saves each one (REQ-RUN).
 *
 *   npm run work -- [--model claude-haiku-5-5] [--repeats 3] [--rules none,clear] [--only search] [--at-most 12] [--out sessions]
 *
 * Exit codes: 0 all done, 10 more to do, 75 cut off (start it again later), 76 paused close to a plan limit.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { MODELS } from "../src/lib/brief.ts";
import { checkEnvironment } from "../src/lib/claude-run.ts";
import { jobPath, planJobs, SessionSchema } from "../src/lib/session.ts";
import { runSession } from "../src/run/session.ts";
import { at, readRules } from "./files.ts";

const { values } = parseArgs({
  options: {
    model: { type: "string", default: MODELS[0] }, repeats: { type: "string", default: "3" }, rules: { type: "string", default: "none,vague,clear,long,quick" },
    only: { type: "string", default: "" }, "at-most": { type: "string", default: "1000" }, out: { type: "string", default: "sessions" }, "at-once": { type: "string", default: "3" },
  },
});
const count = z.coerce.number().int().min(1);
checkEnvironment(process.env);
const version = execFileSync(process.env["CLAUDE_BIN"] ?? "claude", ["--version"], { encoding: "utf8" }).trim();
const rules = await readRules(values.rules.split(","));
const wanted = planJobs({ model: z.enum(MODELS).parse(values.model), repeats: count.parse(values.repeats), rules });
const missing = wanted.filter((job) => job.story.includes(values.only) && !existsSync(at(`${values.out}/${jobPath(job)}`)));
const jobs = missing.slice(0, count.parse(values["at-most"]));

let next = 0;
let stop: "cut off" | "paused" | null = null;
async function work(): Promise<void> {
  for (let job = jobs[next++]; job && !stop; job = jobs[next++]) {
    const ran = await runSession(job, rules[job.rules] ?? null, version);
    if (ran.use.nearLimit) stop ??= "paused";
    if ("interrupted" in ran) {
      stop = "cut off";
      console.log(`${jobPath(job)}: cut off: ${ran.interrupted}`);
      return;
    }
    const session = SessionSchema.parse(ran.session);
    const path = at(`${values.out}/${jobPath(job)}`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${JSON.stringify(session, null, 1)}\n`);
    const { verdict: v } = session;
    const limits = Object.entries(ran.use.limits).map(([limit, said]) => `${limit} ${said}`).join(", ");
    console.log(`${jobPath(job)}: ${v.tests} tests, ${v.wrong.length} wrong, ${v.caught.length}/${v.caught.length + v.missed.length} bugs, ${Object.values(v.rules).filter(Boolean).length}/8 rules, ${session.turns} turns, $${session.listPriceUsd.toFixed(3)} at list price, ${Math.round(session.durationMs / 1000)} s; ${limits || "no word on limits"}`);
  }
}
await Promise.all(Array.from({ length: count.parse(values["at-once"]) }, work));
if (stop === "cut off") process.exitCode = 75;
else if (stop === "paused" && next < missing.length) process.exitCode = 76;
else if (jobs.length < missing.length) process.exitCode = 10;
