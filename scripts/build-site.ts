/** Builds the results page into site/ from the saved sessions (REQ-SITE-001). Calls no model. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { MODELS, RULE_SETS } from "../src/lib/brief.ts";
import { fewest, PER_STORY } from "../src/lib/compare.ts";
import { copyOf } from "../src/site/copy.ts";
import { page, rowsOf, type Rules } from "../src/site/site.ts";
import { at, readRules, readSessions } from "./files.ts";

const sessions = await readSessions(process.argv[2]);
const rules = (await readRules(RULE_SETS)) as Rules;
// Only models that every rule file has been fully run with.
const models = MODELS.filter((m) => { const rows = rowsOf(sessions, rules, m); return rows.length === RULE_SETS.length && rows.every((r) => fewest(r.sessions) >= PER_STORY); });
await mkdir(at("site"), { recursive: true });
const html = models.length === 0 ? "<!doctype html><title>Do AI coding rules work?</title><p>The sessions are still running." : page(sessions, rules, models, copyOf(sessions, rules, models), await readFile(at("web/site.css"), "utf8"));
await writeFile(at("site/index.html"), html);
console.log(`site/index.html, with ${models.join(" and ") || "no complete model yet"}`);
