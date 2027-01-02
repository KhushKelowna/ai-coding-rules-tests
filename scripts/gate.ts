/**
 * Blocks rules that make the agent's work worse (REQ-GATE). Reads saved sessions and calls no model.
 *
 *   npm run gate                                       rules/clear.md here against the one on origin/main
 *   npm run gate -- --base clear --candidate quick     two rule files in rules/
 */
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { MODELS } from "../src/lib/brief.ts";
import { gate, gateText } from "../src/lib/compare.ts";
import { hashOf } from "../src/lib/session.ts";
import { at, readRules, readSessions } from "./files.ts";

const { values } = parseArgs({ options: { base: { type: "string" }, candidate: { type: "string", default: "clear" }, model: { type: "string", default: MODELS[0] } } });

function onMain(): string | undefined {
  try {
    return execFileSync("git", ["show", "origin/main:rules/clear.md"], { cwd: at("."), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return undefined;
  }
}
const named = async (name: string) => (await readRules([name]))[name] ?? null;
const before = values.base === undefined ? onMain() : await named(values.base);
const after = await named(values.candidate);

if (before === undefined) console.log("PASS: there are no rules on main yet, so there is nothing to compare with.");
else if (hashOf(before) === hashOf(after)) console.log("PASS: the rules have not changed.");
else {
  const sessions = (await readSessions()).filter((s) => s.model === values.model);
  const result = gate(sessions.filter((s) => s.rulesHash === hashOf(before)), sessions.filter((s) => s.rulesHash === hashOf(after)));
  console.log(gateText(result));
  if (!result.pass) process.exitCode = 1;
}
